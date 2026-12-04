/** Rounded axis range with 3–5 evenly spaced ticks. */
export function niceScale(min, max, { fromZero = false } = {}) {
  if (fromZero) min = 0;
  if (min === max) {
    const pad = Math.max(1, Math.abs(min) * 0.1);
    min = fromZero ? 0 : min - pad;
    max += pad;
  }
  const rawStep = (max - min) / 3;
  const mag = 10 ** Math.floor(Math.log10(rawStep));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= rawStep);
  const lo = Math.floor(min / step) * step;
  const hi = Math.ceil(max / step) * step;
  const ticks = [];
  for (let t = lo; t <= hi + step / 2; t += step) ticks.push(Math.round(t * 1000) / 1000);
  return [lo, hi, ticks];
}

/** Short number for axis labels: 2500 → "2.5k" */
export function shortNumber(n) {
  if (Math.abs(n) >= 1000) return `${Math.round(n / 100) / 10}k`;
  return String(Math.round(n * 10) / 10);
}
