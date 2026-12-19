import { test, expect } from "bun:test";
import { Group } from "three";
import { wing } from "./maple";
import { Valley } from "../simulation/valley";

test("the two maple fans beat together on their spars and glide on a dive", () => {
  const scene = new Group(),
    left = wing(scene, -1),
    right = wing(scene, 1);
  function stroke(effort: number) {
    let bottom = Infinity,
      top = -Infinity;
    for (let i = 0; i < 32; i++) {
      const phase = (i * Math.PI) / 16;
      left.pose(1, phase, effort);
      right.pose(1, phase, effort);
      const a = left.tip(),
        b = right.tip();
      expect(a.x).toBeCloseTo(-b.x);
      expect(a.y).toBeCloseTo(b.y);
      expect(a.distanceTo(left.spar(true))).toBeCloseTo(5.4, 1);
      bottom = Math.min(bottom, a.y);
      top = Math.max(top, a.y);
    }
    return top - bottom;
  }
  const flap = stroke(0);
  expect(flap).toBeGreaterThan(3.3);
  expect(stroke(1)).toBeGreaterThan(flap);
  expect(stroke(-1)).toBeLessThan(flap * 0.6);
});

test("climbing increases cadence without a frame-rate dependent phase jump", () => {
  function beat(hz: number, y: number) {
    const game = new Valley();
    game.stage = "flight";
    for (let i = 0; i < hz * 2; i++) game.step(1 / hz, { x: 1, y });
    return game.beat;
  }
  expect(beat(60, 1)).toBeGreaterThan(beat(60, 0));
  expect(beat(60, 0)).toBeGreaterThan(beat(60, -1));
  expect(Math.abs(beat(30, 1) - beat(120, 1))).toBeLessThan(0.06);
});
