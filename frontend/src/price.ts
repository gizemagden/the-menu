const gbp = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "GBP",
});

/** Numeric value of a price string, or 0 when it is not a number. */
export function priceValue(price: string): number {
  const n = Number(price);
  return Number.isFinite(n) ? n : 0;
}

/** "12.5" becomes "£12.50"; anything that is not a number is shown as typed. */
export function formatPrice(price: string): string {
  const trimmed = price.trim();
  const n = Number(trimmed);
  if (trimmed === "" || !Number.isFinite(n)) return price;
  return gbp.format(n);
}
