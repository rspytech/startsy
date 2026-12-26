// Numbers as India writes them, with lakh and crore: in the game, on the pages outside it and in the emails.
export const three = (v) => (v >= 100 ? Math.round(v).toLocaleString("en-IN") : v >= 10 ? String(Math.floor(v * 10) / 10) : String(Math.floor(v * 100) / 100));
export function num(v) {
  const a = Math.abs(v), sign = v < 0 ? "−" : "";
  if (a < 1e5) return sign + Math.floor(a).toLocaleString("en-IN");
  if (a < 1e7) return `${sign}${three(a / 1e5)}\u00a0L`; // never a new line between a number and its unit
  if (a < 1e12) return `${sign}${three(a / 1e7)}\u00a0Cr`;
  if (a < 1e17) return `${sign}${three(a / 1e12)}\u00a0L\u00a0Cr`;
  return `${sign}${(a / 1e12).toExponential(2).replace("e+", "e")}\u00a0L\u00a0Cr`;
}
