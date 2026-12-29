-- Financial and audit records must only be changed through trusted server-side workflows.
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER
ON TABLE
  public.audit_logs,
  public.commissions,
  public.financial_ledger_entries,
  public.invoices,
  public.refunds,
  public.vendor_payouts
FROM anon, authenticated;

GRANT SELECT ON TABLE
  public.audit_logs,
  public.commissions,
  public.financial_ledger_entries,
  public.invoices,
  public.refunds,
  public.vendor_payouts
TO authenticated;
