const usd0 = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const int = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

export const formatUsd = (n: number) => usd0.format(Math.round(n));
export const formatInt = (n: number) => int.format(Math.round(n));
export const formatHours = (n: number) => (n >= 100 ? formatInt(n) : (Math.round(n * 10) / 10).toFixed(1));

export const formatHires = (n: number) => (Math.round(n * 10) / 10).toFixed(1);

export function formatUsdShort(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 10_000) return `$${Math.round(n / 1000)}k`;
  if (n >= 1_000) return `$${(n / 1000).toFixed(1)}k`;
  return formatUsd(n);
}
