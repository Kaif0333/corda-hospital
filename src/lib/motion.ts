// When the site holds still. A phone or tablet that asks for less motion gets the still version. A computer plays in full and gets a
// switch in its header instead, because Windows sends the same signal whenever its window effects are off, which is often done for speed.
// globals.css follows the same rule: change both together.
const ASKS = "(prefers-reduced-motion: reduce)", COMPUTER = "(hover: hover) and (pointer: fine)", KEY = "corda-motion";
/** A computer that asks for less motion: the only place the switch is shown. */
export const SWITCH = `${ASKS} and ${COMPUTER}`;

export const isComputer = () => matchMedia(COMPUTER).matches;
/** On a computer the choice lives on <html data-motion="less">, where the styles can see it too. */
export const holdStill = () => document.documentElement.dataset.motion === "less" || (matchMedia(ASKS).matches && !isComputer());

function mark(less: boolean) { const d = document.documentElement.dataset; if (less) d.motion = "less"; else delete d.motion; }
export function chooseMotion(less: boolean) {
  mark(less);
  try { if (less) localStorage.setItem(KEY, "less"); else localStorage.removeItem(KEY); } catch { /* storage is blocked: the choice lasts until the page closes */ }
}
/** Puts the remembered choice on the page, and drops it if the computer stops asking. */
export function restoreMotion() { try { mark(matchMedia(SWITCH).matches && localStorage.getItem(KEY) === "less"); } catch { /* storage is blocked */ } }
/** The same, run before the first paint so nothing jumps. */
export const motionScript = `try{if(matchMedia("${SWITCH}").matches&&localStorage.getItem("${KEY}")==="less")document.documentElement.dataset.motion="less"}catch(e){}`;
