export function firstDefined<T>(...values: Array<T | undefined | null>): T | undefined {
  for (const v of values) if (v !== undefined && v !== null) return v;
  return undefined;
}

export function asString(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

export function asNumber(value: unknown): number | undefined {
  return typeof value === "number" ? value : undefined;
}

export function formatDateTime(value: unknown): string {
  const raw = asString(value);
  if (!raw) return "—";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  return d.toLocaleString(undefined, {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatMoneyCents(value: unknown): string {
  const cents = asNumber(value);
  if (cents === undefined) return "—";
  const amount = cents / 100;
  return new Intl.NumberFormat(undefined, { style: "currency", currency: "ISK" }).format(amount);
}
