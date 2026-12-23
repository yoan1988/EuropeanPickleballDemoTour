export const EVENT_PRICE_CENTS = 10_000;
export const ALL_EVENTS_PRICE_CENTS = 90_000;
export const ALL_EVENTS_MONTHS = 3;
export const ALL_EVENTS_MONTHLY_CENTS = 30_000;

export function formatEuros(cents: number): string {
  const euros = cents / 100;
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: euros % 1 === 0 ? 0 : 2,
  }).format(euros);
}
