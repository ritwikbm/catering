export type Database = {
  public: {
    Enums: {
      order_status:
        | "draft"
        | "pending_vendor_confirmation"
        | "quotation_sent"
        | "awaiting_customer_acceptance"
        | "awaiting_payment"
        | "confirmed"
        | "preparing"
        | "ready_for_dispatch"
        | "out_for_delivery"
        | "delivered"
        | "completed"
        | "cancellation_requested"
        | "cancelled"
        | "disputed"
        | "refunded";
      payment_method: "bkash" | "nagad" | "card" | "bank_transfer" | "cash" | "manual";
      payment_status: "pending" | "initiated" | "authorized" | "paid" | "failed" | "refunded" | "partially_refunded";
    };
  };
};
