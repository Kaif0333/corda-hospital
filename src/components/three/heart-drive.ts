/** Written by the page as it scrolls, read by the scene on every frame. */
export type Drive = { /** size on screen, 1 = full */ size: number; /** centre, as fractions of the canvas */ x: number; y: number; open: number; turn: number; px: number; py: number; light: number };
export const newDrive = (): Drive => ({ size: 1, x: 0.5, y: 0.5, open: 0, turn: 0, px: 0, py: 0, light: 1 });
export const chambers = [{ id: "RA", name: "Right atrium" }, { id: "LA", name: "Left atrium" }, { id: "RV", name: "Right ventricle" }, { id: "LV", name: "Left ventricle" }] as const;

