// One heartbeat, shared by the 3D heart and the trace behind it so they never drift apart.
export const BEAT = 60 / 64; // seconds: 64 beats a minute
const bump = (x: number, at: number, w: number) => Math.exp(-(((x - at) / w) ** 2));
const ease = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** The height of the trace at a moment in time, from about -0.3 to 1. */
export function ecg(seconds: number) {
  const x = ((seconds / BEAT) % 1 + 1) % 1;
  return 0.13 * bump(x, 0.12, 0.028) - 0.14 * bump(x, 0.187, 0.009) + bump(x, 0.21, 0.0115) - 0.3 * bump(x, 0.236, 0.011) + 0.27 * bump(x, 0.44, 0.045);
}
/** How hard each half of the heart is squeezing, 0 to 1: the upper chambers first, then the lower. */
export function squeeze(seconds: number): [atria: number, ventricles: number] {
  const x = ((seconds / BEAT) % 1 + 1) % 1;
  return [bump(x, 0.16, 0.05), ease(0.2, 0.34, x) * (1 - ease(0.42, 0.66, x))];
}
