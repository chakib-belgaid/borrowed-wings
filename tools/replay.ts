import { demo, detour, storyTime, FilmFrame } from "./timing";
import { Book, Garden, Towers } from "../src/simulation/spreads";
import { mix, range, LANE, NEAR, type Steering, type Valley } from "../src/simulation/valley";

export const fps = 24,
  seconds = 149,
  frames = seconds * fps;
// Steering is in page coordinates. Nothing writes positions, folds, water
// heights, wheel angles or completion flags into the live simulation.
const cues: [number, "view" | "fold" | "back" | "turn" | "drive" | "fox"][] = [
  [2.35, "view"],
  [9.92, "view"],
  [14.97, "fold"],
  [17.43, "fold"],
  [26.61, "fold"],
  [30.47, "fold"],
  [38.35, "turn"],
  [49.38, "view"],
  [56.64, "fold"],
  [58.37, "fold"],
  [63.72, "back"],
  [68.52, "back"],
  [75.57, "fold"],
  [77.34, "fold"],
  [86.59, "turn"],
  [97.63, "view"],
  [103.11, "fold"],
  [104.89, "drive"],
  [106.43, "fox"],
  [110.75, "drive"],
  [111.97, "drive"],
  [113.2, "drive"],
  [115.11, "fox"],
  [119.14, "drive"],
  [120.37, "drive"],
  [122.48, "fold"],
  [128.56, "fold"],
];
const flight = [
  [19.99, -4.44, 1.22, LANE],
  [22.71, 0.22, 1.98, LANE],
  [23.96, 0.65, 1.79, LANE],
  [26.16, NEAR, 1.27, LANE],
];
function steer(b: Book, direct: boolean): Steering {
  const t = b.clock + (direct && b.index > 0 ? detour : 0);
  const idle = { x: 0, y: 0 };
  const aim = (x: number, z: number, y = 0) => ({ ...idle, target: { x, y, z } });
  if (b.current.stage === "flight") {
    let n = 1;
    while (n < flight.length - 1 && t > flight[n][0]) n++;
    const a = flight[n - 1],
      z = flight[n],
      k = range(t, a[0], z[0]);
    return aim(mix(a[1], z[1], k), mix(a[3], z[3], k), mix(a[2], z[2], k));
  }
  if (b.current instanceof Garden) {
    if (!direct && t >= 54.5 && t < 56.59) return aim(-12.28, 5);
    if (t >= 70.09 && t < 72.16) return aim(-12.28, -7);
    if (t >= 72.16 && t < 75.5) return aim(4.72, -7);
    if (t >= 82.69 && t < 85.89) return aim(21.86, -7);
  }
  if (b.current instanceof Towers) {
    if (t >= 124.01 && t < 127.97) return aim(7.21, 0.06);
    if (t >= 131.06 && t < 135.33) return aim(19.77, 0);
  }
  return idle;
}
export function shot(t: number) {
  const swing = (a: number, b: number, c: number) => range(t, a, b) - range(t, b, c);
  return {
    moved: false,
    yaw:
      0.17 * swing(13.5, 16.1, 18.0) -
      0.12 * swing(20.75, 23.9, 26.4) +
      0.23 * swing(29.5, 35.4, 39.2) -
      0.28 * swing(53.65, 57.45, 59.15) +
      0.18 * swing(70.15, 72.45, 75.07) -
      0.31 * swing(80.9, 84.3, 87.1) -
      0.19 * swing(101.36, 103.34, 105.29) +
      0.11 * swing(123.65, 127.65, 130.35) -
      0.43 * swing(131.05, 134.8, 137.95),
    pitch: 0.147 + 0.09 * swing(30.75, 34.3, 37.96),
    zoom:
      1 -
      0.126 * swing(13.8, 16.12, 18.18) -
      0.129 * swing(21.25, 23.13, 25.42) -
      0.11 * swing(30.5, 35.04, 38.3) -
      0.115 * swing(53.73, 56.4, 58.87) -
      0.13 * swing(70.29, 72.9, 76.45) -
      0.121 * swing(81.96, 85.13, 87.29) -
      0.136 * swing(101.65, 103.11, 105.12) -
      0.147 * swing(131.47, 134.55, 136.03),
  };
}
// A 135-degree shutter. Save the actual simulation at both ends and five
// instants in between, so a moving wing can pass in front of a moving tree.
export const shutter = [0, 1, 2, 3, 4, 5, 6].map((n) => n / 16);

function snapshot(book: Book, direct: boolean) {
  const frame = direct ? new FilmFrame() : new Book();
  const pages = frame.pages;
  Object.assign(frame, book);
  for (const [j, g] of pages.entries()) Object.assign(g, book.pages[j]);
  frame.pages = pages;
  return frame;
}

export function take(direct = false) {
  const rate = direct ? demo.fps : fps;
  const count = direct ? demo.seconds * rate : frames;
  const commands: typeof cues = direct
    ? cues
        .filter(([time]) => time < 56 || time > 70)
        .map(([time, key]) => [time > 70 ? time - detour : time, key])
    : cues;
  const clock = (frame: number) => (direct ? storyTime(frame / rate) : frame / rate);
  const book = new Book(),
    states: Book[] = [],
    exposures: Book[][] = [];
  const audio: { at: number; cue: Parameters<Valley["cue"]>[0] }[] = [];
  let screenTime = 0;
  for (const p of book.pages) p.cue = (cue) => audio.push({ at: direct ? screenTime : book.clock, cue });
  let next = 0;
  for (let i = 0; i < count; i++) {
    screenTime = i / rate;
    const now = clock(i),
      dt = clock(i + 1) - now;
    while (
      next < commands.length &&
      (direct ? commands[next][0] <= now + dt * 0.5 : i >= Math.round(fps * commands[next][0]))
    ) {
      const action = commands[next++][1];
      if (action === "turn") {
        if (!book.turn(1)) throw Error(`Locked page at ${i / rate}`);
      } else if (action === "view") book.toggle();
      else if (book.locked) throw Error("Fold during page turn");
      else if (action === "drive") book.pages[2].drive(1);
      else if (action === "fox") book.pages[2].callFox();
      else book.current.action(action === "back");
    }
    const frame = snapshot(book, direct);
    states.push(frame);
    if (direct) {
      const samples = [frame];
      let prev = now;
      for (let j = 1; j < shutter.length; j++) {
        const time = clock(i + shutter[j]);
        book.step(time - prev, steer(book, true));
        screenTime = (i + shutter[j]) / rate;
        samples.push(snapshot(book, true));
        prev = time;
      }
      exposures.push(samples);
      const rest = clock(i + 1) - prev;
      const steps = Math.ceil(rest * 120);
      const end = shutter[shutter.length - 1];
      for (let n = 0; n < steps; n++) {
        screenTime = (i + end + ((1 - end) * n) / steps) / rate;
        book.step(rest / steps, steer(book, true));
      }
    } else {
      for (let n = 0; n < 5; n++) book.step(1 / (fps * 5), steer(book, false));
    }
  }
  if (
    !book.solved ||
    book.index !== 2 ||
    !book.atEnd ||
    !states[0].closed ||
    book.completed !== 3 ||
    (!direct &&
      (states[63 * fps].pages[1].dock !== 0 ||
        states[70 * fps].pages[1].form !== "raft" ||
        states[63 * fps].pages[1].outflow !== 0 ||
        states[70 * fps].pages[1].outflow !== 1)) ||
    book.pages[1].dock !== 2 ||
    book.pages[0].walk !== 1 ||
    book.pages[2].bridge !== 1
  )
    throw Error("Unfinished replay");
  return { states, audio, exposures };
}
