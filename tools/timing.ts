import { Book } from "../src/simulation/spreads";
import { range } from "../src/simulation/terrain";

// Let the cloth come into view as the lens climbs above the set. The play
// camera normally visits a different object on the way out of each world.
export class FilmFrame extends Book {
  get above() {
    return range(this.reveal, 0.32, 0.86);
  }
}

// Film seconds and simulation seconds. Spend time on hinges and page turns,
// pick up speed on long walks. The garden takes the direct route to ivory.
const beats = [
  [0, 0],
  [1.9, 2.35],
  [4.1, 4.5],
  [7.4, 9.92],
  [10.9, 14.4],
  [12.85, 17.43],
  [14.9, 20],
  [18.9, 26.61],
  [21.22, 30.47],
  [25.2, 36.98],
  [26.17, 38.35],
  [29.3, 41.6],
  [32, 44.55],
  [34.85, 49.38],
  [38.25, 53.8],
  [38.8, 54.38],
  [42.15, 59.57],
  [43.25, 61.34],
  [46.9, 65.69],
  [49.94, 70.59],
  [53, 73.85],
  [55.6, 76.8],
  [58.53, 81.63],
  [61.93, 86.05],
  [62.65, 87.11],
  [63.85, 88.89],
  [64.65, 90.43],
  [66.45, 94.75],
  [68.48, 99.11],
  [70.48, 103.14],
  [72.16, 106.48],
  [73.12, 108.01],
  [75.55, 112.56],
  [77.1, 115.06],
  [78.9, 117.83],
  [80.14, 120.4],
  [83.24, 123.7],
  [85.25, 125.75],
  [89.5, 133],
];

// A monotone Hermite curve keeps the speed continuous at each cue.
function slope(i: number) {
  const [a, u] = beats[i],
    [b, v] = beats[i + 1];
  return (v - u) / (b - a);
}
const speeds = beats.map((_, i) => {
  if (!i) return slope(0);
  if (i === beats.length - 1) return slope(i - 1);
  return 2 / (1 / slope(i - 1) + 1 / slope(i));
});
export function storyTime(t: number) {
  const i = beats.findIndex(([end]) => t < end);
  if (i < 0) return beats[beats.length - 1][1];
  if (!i) return 0;
  const [a, u] = beats[i - 1],
    [b, v] = beats[i];
  const f = (t - a) / (b - a);
  return (
    u + (v - u) * f * f * (3 - 2 * f) + (b - a) * f * (1 - f) * ((1 - f) * speeds[i - 1] - f * speeds[i])
  );
}
export const demo = { fps: 60, seconds: beats[beats.length - 1][0] };
export const detour = 16;
export function orbitTime(clock: number) {
  // The skipped detour contains no camera keys needed after departure.
  return clock < 54 ? clock : clock + detour;
}
