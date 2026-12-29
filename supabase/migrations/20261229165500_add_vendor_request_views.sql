create table if not exists public.vendor_request_views (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references public.vendors(id) on delete cascade,
  quotation_request_id uuid not null references public.quotation_requests(id) on delete cascade,
  viewed_at timestamptz not null default now(),
  constraint vendor_request_views_vendor_request_unique unique (vendor_id, quotation_request_id)
);

create index if not exists vendor_request_views_vendor_viewed_idx
  on public.vendor_request_views (vendor_id, viewed_at desc);

alter table public.vendor_request_views enable row level security;

revoke all on table public.vendor_request_views from anon, authenticated;
grant select on table public.vendor_request_views to authenticated;

drop policy if exists vendor_request_views_select_own on public.vendor_request_views;
create policy vendor_request_views_select_own
  on public.vendor_request_views
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.vendor_members vm
      where vm.vendor_id = vendor_request_views.vendor_id
        and vm.user_id = auth.uid()
        and vm.is_active = true
    )
  );

create or replace function public.mark_vendor_request_view(p_request_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_vendor_id uuid;
  v_request public.quotation_requests%rowtype;
  v_has_invite boolean;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  select vm.vendor_id
    into v_vendor_id
  from public.vendor_members vm
  join public.vendors v on v.id = vm.vendor_id
  where vm.user_id = v_user_id
    and vm.is_active = true
    and vm.role in ('owner', 'member')
  order by case when vm.role = 'owner' then 0 else 1 end
  limit 1;

  if v_vendor_id is null then
    raise exception 'Active vendor membership required';
  end if;

  select *
    into v_request
  from public.quotation_requests qr
  where qr.id = p_request_id;

  if not found then
    raise exception 'Request not found';
  end if;

  select exists (
    select 1
    from public.quotation_recipients recipient
    where recipient.quotation_request_id = p_request_id
      and recipient.vendor_id = v_vendor_id
  ) into v_has_invite;

  if not (
    (v_request.is_public = true and v_request.status = 'open')
    or v_has_invite
  ) then
    raise exception 'Request is not available to this vendor';
  end if;

  insert into public.vendor_request_views (vendor_id, quotation_request_id)
  values (v_vendor_id, p_request_id)
  on conflict (vendor_id, quotation_request_id) do nothing;

  return true;
end;
$function$;

revoke all on function public.mark_vendor_request_view(uuid) from public, anon;
grant execute on function public.mark_vendor_request_view(uuid) to authenticated;
