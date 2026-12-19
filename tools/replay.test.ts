import { test, expect } from "bun:test";
import { PerspectiveCamera, Vector3 } from "three";
import { take, seconds, fps, shutter } from "./replay";
import { motion, place, pose, stabilize, taps } from "./motion";
import { demo, storyTime } from "./timing";
import { flightPath } from "./trail";

const { states, audio, exposures } = take(true);
const at = (t: number) => states[Math.round(t * demo.fps)];

test("the 60 fps shutter samples the live folds at a constant exposure center", () => {
  expect(demo.fps).toBe(60);
  expect(states).toHaveLength(5370);
  for (const speed of [0, 3, 10, 25]) {
    const times = taps(speed, false).map((i) => shutter[i]);
    expect(times.reduce((a, b) => a + b) / times.length).toBeCloseTo(0.1875, 8);
  }
  expect(taps(0, true)).toHaveLength(shutter.length);
  expect(
    exposures.every(
      (samples, i) =>
        samples[0] === states[i] &&
        samples.every(
          (sample, j) => Math.abs(sample.clock - storyTime((i + shutter[j]) / demo.fps)) < 1e-6,
        ),
    ),
  ).toBeTrue();
  for (const t of [30.68, 54.3]) {
    const i = Math.round(t * demo.fps);
    const turns = [...exposures[i], states[i + 1]].map((b) => b.curl);
    expect(turns.every((curl, j) => j === 0 || curl > turns[j - 1])).toBeTrue();
  }
});

test("smoothing rejects camera shake without delaying a pan or flipping rotation", () => {
  const camera = new PerspectiveCamera(36, 16 / 9);
  const focus = new Vector3();
  const raw = Array.from({ length: 181 }, (_, i) => {
    const x = (i - 90) * 0.04;
    camera.position.set(x, i % 2 ? 0.03 : -0.03, 12);
    camera.quaternion.set(0, 0, 0, i % 2 ? -1 : 1);
    return pose(camera, focus.set(x, 0, 0));
  });
  const filtered = stabilize(raw, 60);
  expect(motion(raw)[90].acceleration).toBeGreaterThan(10);
  expect(motion(filtered)[90].acceleration).toBeLessThan(0.01);
  place(filtered, 90, 0.25, camera, focus);
  expect(camera.position.x).toBeCloseTo(0.01, 7);
  expect(focus.x).toBeCloseTo(0.01, 7);
  expect(Math.abs(camera.quaternion.w)).toBeCloseTo(1, 7);
  expect(
    filtered.every((p) => Number.isFinite(p.eye.x) && Math.abs(p.orientation.length() - 1) < 1e-6),
  ).toBeTrue();
});

test("one continuous run from the closed cover to the fox's home", () => {
  expect(demo.seconds).toBeGreaterThanOrEqual(75);
  expect(demo.seconds).toBeLessThanOrEqual(90);
  expect(states.length).toBe(demo.fps * demo.seconds);
  expect(states[0].closed).toBeTrue();
  expect(at(16).pages[0].stage).toBe("flight");
  expect(at(25.5).pages[0].walk).toBe(1);
  expect(at(43).pages[1].dock).toBe(2);
  expect(at(44.5).pages[1].outflow).toBe(1);
  expect(at(45.65).pages[1].outflow).toBe(0);
  expect(at(67).pages[2].brake).toBe(1);
  expect(at(77).pages[2].bridge).toBe(1);
  expect(states.at(-1)?.atEnd).toBeTrue();
  expect(states.at(-1)?.completed).toBe(3);
  expect(
    audio.every(({ at }, i) => at >= 0 && at < demo.seconds && (!i || at >= audio[i - 1].at)),
  ).toBeTrue();
});
test("no skips, duplicate frames or abrupt time changes across the two page turns", () => {
  const delta = states.slice(1).map((b, i) => b.clock - states[i].clock);
  expect(Math.min(...delta)).toBeGreaterThan(0);
  expect(Math.max(...delta)).toBeLessThan(3 / demo.fps);
  expect(Math.max(...delta.slice(1).map((d, i) => Math.abs(d - delta[i])))).toBeLessThan(0.005);
  expect(states.every((b, i) => Math.abs(b.clock - storyTime(i / demo.fps)) < 1e-6)).toBeTrue();
  const turns = states.flatMap((b, i) => (i && states[i - 1].index !== b.index ? [i / demo.fps] : []));
  expect(turns.length).toBe(2);
  for (const time of turns) {
    expect(at(time).curl).toBeGreaterThan(0.47);
    expect(at(time).curl).toBeLessThan(0.63);
    expect(flightPath(time - 1)?.x).toBeGreaterThan(0.65);
    expect(flightPath(time + 1)?.x).toBeLessThan(0.37);
    for (const offset of [-1, 0, 1, 2.1, 4.2]) {
      expect(flightPath(time + offset)?.strength).toBe(1);
    }
    expect(at(time + 2.1).browsing).toBeTrue();
    expect(at(time + 5).pop).toBe(1);
  }
});
test("the separate long walkthrough still shows the unsuccessful fold and the reversal", () => {
  const feature = take().states;
  expect(feature).toHaveLength(seconds * fps);
  expect(feature[63 * fps].pages[1].dock).toBe(0);
  expect(feature[70 * fps].pages[1].outflow).toBe(1);
  expect(feature.at(-1)?.atEnd).toBeTrue();
});
