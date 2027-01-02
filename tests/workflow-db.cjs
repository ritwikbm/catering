// From repo root: npm install --prefix ../fixture-tools --ignore-scripts @electric-sql/pglite@0.3.14
// NODE_PATH=../fixture-tools/node_modules node tests/workflow-db.cjs
// In-memory PostgreSQL only. The fixture models relevant grants, not all Supabase services.
const { PGlite } = require('@electric-sql/pglite')
const fs = require('node:fs')
const assert = require('node:assert/strict')
const db = new PGlite()
const sql = text => db.exec(text)
const rows = async text => (await db.query(text)).rows
const denied = async text => assert.rejects(sql(text), e => e.code === '42501')
const me = '00000000-0000-0000-0000-000000000001'
const other = '00000000-0000-0000-0000-000000000002'
const migrations = ['20270101150000_profile_vendor_access','20270101150100_active_vendor_order']
// Extract literal vendor projections, excluding nested non-vendor relations.
function vendorColumns() {
  const columns = new Set()
  let total = 0
  for (const file of fs.globSync(['app/**/*.tsx','lib/**/*.ts','components/**/*.tsx'])) {
    if (!fs.statSync(file).isFile()) continue
    const src = fs.readFileSync(file,'utf8')
    for (const pattern of [/\bvendors\(([^)]*)\)/g, /\.from\("vendors"\)\s*\.select\(\s*["`]([^"`]+)["`]/g]) {
      for (const [,list] of src.matchAll(pattern)) {
        total++
        for (const col of list.replace(/\b\w+\((?:[^()]|\([^()]*\))*\)/g,'').split(',').map(x=>x.trim()).filter(Boolean)) {
          assert.match(col,/^[a-z_]+$/,file)
          columns.add(col)
        }
      }
    }
  }
  assert(total>20 && columns.has('gallery_urls'))
  console.log('Testing',total,'literal projections across',columns.size,'vendor fields')
  return [...columns].join(',')
}
async function run() {
  await sql(`
    create role anon; create role authenticated;
    create schema auth;
    create function auth.uid() returns uuid language sql stable as
      $$select nullif(current_setting('fixture.uid',true),'')::uuid$$;
    grant usage on schema auth to authenticated;
    create table profiles(id uuid primary key, preferences jsonb default '{}', internal_admin_notes text);
    insert into profiles(id) values ('${me}'),('${other}');
    alter table profiles enable row level security;
    create policy self on profiles for all using(id=auth.uid()) with check(id=auth.uid());
    grant select(id) on profiles to authenticated;
    create table vendor_documents(status text constraint vendor_documents_status_check
      check(status in ('pending','approved','rejected')));
    insert into vendor_documents values ('pending');
    create table vendor_members(user_id uuid, vendor_id uuid, created_at timestamptz, is_active boolean);
    create table vendors(id uuid primary key, owner_id uuid, business_name text, slug text, tagline text,
      description text, logo_url text, cover_url text, status text, phone text, email text, website text,
      min_order_quantity integer, lead_time_hours integer, city text, district text, is_featured boolean,
      created_at timestamptz, updated_at timestamptz, business_type text, onboarding_step integer,
      category_details jsonb, service_categories text[], portfolio_urls text[], years_experience integer,
      approval_notes text, submitted_at timestamptz, gallery_urls text[], admin_notes text, commission_rate numeric,
      verified_at timestamptz);
    insert into vendors(id,status,phone,approval_notes) values
      ('${other}','draft','fixture2','completion'),('${me}','verified','fixture1','approved');
    insert into vendor_members values ('${me}','${other}',now(),true),('${me}','${me}',now(),true);
    alter table vendors enable row level security;
    create policy visible on vendors for select using(status='verified');
    grant select on vendors to anon,authenticated;
    grant update(phone) on vendors to authenticated;
    set fixture.uid='${me}'; set role authenticated;`)
  await denied('select preferences from profiles')
  await denied("update profiles set preferences='{}'")
  assert.equal((await rows('select admin_notes from vendors')).length,1)
  await sql('reset role')
  await assert.rejects(sql("update vendor_documents set status='action_required'"),e=>e.code==='23514')
  for(const m of migrations) await sql(fs.readFileSync('supabase/migrations/'+m+'.sql','utf8'))
  await sql("update vendor_documents set status='action_required'")
  await assert.rejects(sql("update vendor_documents set status='unknown'"),e=>e.code==='23514')
  const fields = vendorColumns()
  for(const role of ['anon','authenticated']){
    await sql('set role '+role)
    assert.equal((await rows('select '+fields+' from vendors')).length,1)
    for(const col of ['admin_notes','approval_notes','email','phone','owner_id','commission_rate','submitted_at'])
      await denied('select '+col+' from vendors')
    assert.deepEqual(await rows('select id from vendors'),[{id:me}])
    if(role==='anon'){
      await denied('select preferences from profiles')
      await denied('select * from get_my_vendor_profile()')
    }
    await sql('reset role')
  }
  await sql('set role authenticated')
  assert.deepEqual(await rows(`update profiles set preferences='{"city":"test"}' returning id`),[{id:me}])
  assert.deepEqual(await rows('select preferences from profiles'),[{preferences:{city:'test'}}])
  await denied('select internal_admin_notes from profiles')
  assert.equal((await rows("select has_column_privilege('vendors','phone','update') ok"))[0].ok,true)
  assert.deepEqual(await rows('select id,phone from get_my_vendor_profile()'),[{id:me,phone:'fixture1'}])
  await sql(`reset role;update vendor_members set created_at=now()+interval '1 day' where vendor_id='${other}';set role authenticated`)
  assert.deepEqual(await rows('select id,approval_notes from get_my_vendor_profile()'),[{id:other,approval_notes:'completion'}])
  await sql(`set fixture.uid='${other}'`)
  assert.deepEqual(await rows('select * from get_my_vendor_profile()'),[])
  assert.deepEqual(await rows('select preferences from profiles'),[{preferences:{}}])
  console.log('PASS PostgreSQL grants, RLS, private fields, document constraint, membership ordering and owner RPC')
}
run().catch(e=>{console.error(e.message,e.code,e.where);process.exitCode=1}).finally(()=>db.close())
