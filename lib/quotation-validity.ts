// valid_until is a calendar date, inclusive in the marketplace's local time.
export function marketDate(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(now);
  return ["year", "month", "day"].map(key => parts.find(p => p.type === key)?.value).join("-");
}

export function expiredOffer(validUntil: string | null | undefined, today: string) {
  return Boolean(validUntil && validUntil < today);
}
