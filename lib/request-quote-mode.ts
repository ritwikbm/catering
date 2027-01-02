// Standalone and standard event-linked quotation requests use one offer per
// vendor. A published procurement must have an explicit, recognised structure.
export function requestQuoteMode(
  request: { event_id?: unknown },
  event: { procurement_structure?: unknown; procurement_state?: unknown } | null | undefined,
): "request" | "item_wise" | null {
  if (!request.event_id) return "request";
  if (!event) return null;
  if (event.procurement_structure === "item_wise") return "item_wise";
  if (event.procurement_structure === "complete") return "request";
  if (event.procurement_structure === null && event.procurement_state === "none") return "request";
  return null;
}

export function hasNewRequestOpportunity(request: { status?: unknown; hasNewOpportunity?: boolean }) {
  return String(request.status || "").toLowerCase() === "open" && request.hasNewOpportunity === true;
}
