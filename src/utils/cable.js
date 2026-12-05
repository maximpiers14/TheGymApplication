import { sumPlates } from "./barbell";

/*
  Cable weights are converted to a 2-pulley baseline, so different cables can be compared:
    2-pulley weight = (stack + add-on plates) × pulleys ÷ 2
  e.g. 4 pulleys, stack 3.4 kg → 3.4 × 4 ÷ 2 = 6.8 kg
*/

export const PULLEY_OPTIONS = [2, 4];
export const BASELINE_PULLEYS = 2;

const round = (n) => Math.round(n * 1000) / 1000;

/** What is on the stack: the pinned stack weight plus add-on plates. */
export function stackTotal({ stack, addOns }) {
  return round(stack + sumPlates(addOns ?? []));
}

/** Is this cable converted to 2 pulleys? (Older saved sets have no setting: they were converted.) */
export const isConverted = (cable) => cable.convert !== false;

/**
 * The weight to save: converted to a 2-pulley cable, or the actual weight on the stack
 * when conversion is switched off (e.g. a machine where the stack is the real weight).
 */
export function cableWeight(cable) {
  if (!isConverted(cable)) return stackTotal(cable);
  return round((stackTotal(cable) * cable.pulleys) / BASELINE_PULLEYS);
}
