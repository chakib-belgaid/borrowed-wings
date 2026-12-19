// +Y is up. The original crossing runs west to east at z = 0.
// Visual tessellation, shadows, footsteps and collision all share this survey.
export const WATER = -1.32;
export const WIDTH = 17;
export const LENGTH = 25;
export const sq = (n: number) => n * n;
export const clamp = (x: number, lo = 0, hi = 1) => Math.max(lo, Math.min(x, hi));
export const mix = (x: number, y: number, t: number) => x + (y - x) * t;
export function smooth(t: number) {
  const u = clamp(t);
  return u * u * (3 - 2 * u);
}
export const range = (x: number, a: number, b: number) => smooth((x - a) / (b - a));
export const arch = (u: number) => Math.sin(Math.PI * u) * 0.43;
export function center(z: number) {
  return (
    range(Math.abs(z), 1, 13) * (1.39 * Math.sin(z * 0.31) + 1.77 * Math.sin(z * 0.145)) +
    range(Math.abs(z), 22, 57) * 6 * Math.sin(z * 0.18)
  );
}
export function bank(s: number, z: number) {
  const r = range(Math.abs(z), 0.36, 7.3);
  const cove = 1.45 + 0.95 * Math.cos(z * 0.43 + s) + 0.42 * Math.cos(z * 0.81);
  return (
    center(z) +
    s * (2.72 + r * (cove + 0.77) + 0.12 * Math.sin(z * 1.63 + s * 1.4) + 0.05 * Math.cos(3.1 * z))
  );
}
export function inland(x: number, z: number) {
  const s = x < center(z) ? -1 : 1;
  return s * (x - bank(s, z));
}
export function land(x: number, z: number) {
  const u = Math.abs(x);
  const v = Math.abs(z);
  const hills =
    0.42 +
    0.36 * Math.sin(0.52 * x + 0.18 * z) * Math.cos(0.37 * z - 0.18 * x) +
    0.26 * Math.sin(0.42 * z - 0.1 * x);
  const bluff = (x > 0 ? 1.68 : 1.04) * Math.exp(-sq((v - 15) / 5.7) - sq((u - 10) / 4.3));
  return (
    range(Math.max(v, u - 5), 1.7, 8) * (hills + bluff) +
    range(u, 10, 19) * 2.34 +
    range(v, 20, 30) * 1.13
  );
}
export function ground(x: number, z: number) {
  return inland(x, z) < 0 ? WATER : land(x, z);
}
export const pines: [number, number, number][] = [
  [-8.45, -1.35, 5.95],
  [-9.6, 2.25, 3.8],
  [8.65, -0.83, 4.2],
  [10.45, -2.67, 6.27],
  [9.18, 3.6, 3.46],
  [-9.46, -6.8, 4.7],
  [7.95, -7.2, 3.2],
  [-8.26, 7.88, 4.5],
  [10.44, 9, 5.6],
  [-12.66, 11.46, 7.55],
  [-11.47, -10.7, 6.5],
  [11.52, -13.6, 5.6],
  [12.68, 15.46, 6.5],
  [-8.25, 17.41, 4.35],
  [8.9, 19.5, 4.08],
  [-9.4, -21.95, 6.2],
  [9.4, -22.6, 5.14],
  [-7.24, -28, 6.1],
  [-9.12, -29.4, 7.58],
  [9.08, -26.4, 4.52],
  [11.3, -30, 6.72],
  [5.13, 28, 4.52],
  [7.3, 30, 6.72],
  [-9.75, 28, 5.42],
  [-12.4, 32.1, 6.12],
];
for (const s of [-1, 1])
  for (let i = 0; i < 18; i++) {
    const z = i * 3.78 - 32 + Math.sin(i * 12.759 + s);
    const x = s * (14.8 + 1.64 * Math.sin(i * 4.48 + s));
    pines.push([x, z, 5.95 + 2.55 * Math.cos(i * 13.571 + s)]);
    pines.push([x + s * 5.2, z + 2, 6.98 + 2.42 * Math.cos(i * 10.54)]);
  }
export function clear(x: number, z: number, extra: number) {
  return !pines.some(([a, b, h]) => sq(x - a) + sq(z - b) < sq(h * 0.046 + extra));
}
export function floorInFlight(x: number, z: number) {
  // Approach cliffs smoothly, even when skimming just above the paper river.
  let floor = mix(WATER + 0.44, land(x, z) + 0.48, range(inland(x, z), -2.1, -0.22));
  for (const [a, b, h] of pines) {
    const d = sq(x - a) + sq(z - b);
    if (d > 36) continue;
    floor = Math.max(floor, (land(a, b) + h + 0.24) * range(Math.sqrt(d), 3.27, 1.16));
  }
  return floor;
}
