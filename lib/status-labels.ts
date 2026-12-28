
export function customerStatusLabel(status: string): string {
  const normalized = String(status || "").toLowerCase();

  const map: Record<string, string> = {
    // Procurement request statuses
    open: "Waiting for caterers to send offers",
    submitted: "Request submitted",
    under_review: "Caterer is reviewing your request",
    closed: "Request closed",
    expired: "Request expired",
    converted: "Converted into an order",

    // Order statuses
    awaiting_confirmation: "Waiting for the caterer to confirm",
    confirmed: "Booking confirmed",
    preparing: "Caterer is preparing your food",
    in_preparation: "Caterer is preparing your food",
    ready: "Food is ready",
    ready_for_dispatch: "Food is ready for delivery",
    out_for_delivery: "Food is on the way",
    dispatched: "Food is on the way",
    delivered: "Food delivered",
    completed: "Order completed",
    cancelled: "Cancelled",
    rejected: "Not accepted",
    disputed: "Under review / dispute",
  };

  return (
    map[normalized] ||
    normalized.replace(/_/g, " ")
  );
}

export function paymentStatusLabel(status: string): string {
  const normalized = String(status || "").toLowerCase();

  const map: Record<string, string> = {
    unpaid: "Payment not sent yet",
    pending: "Payment reference submitted — waiting for verification",
    initiated: "Payment reference submitted — waiting for verification",
    paid: "Payment confirmed",
    confirmed: "Payment confirmed",
    refunded: "Payment refunded",
    failed: "Payment failed",
  };

  return (
    map[normalized] ||
    normalized.replace(/_/g, " ")
  );
}
