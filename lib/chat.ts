export const chatId = (value: string) => /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);

export function chatPath(partner: string, request = "") {
  const query = new URLSearchParams({ with: partner });
  if (request) query.set("request", request);
  return `/messages?${query}`;
}

export function orderChat(order: any, viewer: string, isVendor: boolean, contact: string | null) {
  const quote = order.quotations;
  if (order.quotation_id && (!quote?.quotation_request_id || quote.vendor_id !== order.vendor_id || quote.status !== "accepted")) return null;
  const partner = order.customer_id === viewer ? contact : isVendor ? order.customer_id : null;
  return partner && partner !== viewer ? chatPath(partner, quote?.quotation_request_id) : null;
}
