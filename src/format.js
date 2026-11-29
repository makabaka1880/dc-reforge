export const fmt = (x, d = 2) =>
  Number.isFinite(x) ? x.toFixed(d) : "—";

export const gold = (x) =>
  Number.isFinite(x) ? Math.round(x).toLocaleString("en-US") : "—";

export const pct = (x, d = 0) =>
  Number.isFinite(x) ? (x * 100).toFixed(d) + "%" : "—";

export const signed = (x, d = 2) =>
  Number.isFinite(x)
    ? (x > 0 ? "+" : x < 0 ? "−" : "") + Math.abs(x).toFixed(d)
    : "—";