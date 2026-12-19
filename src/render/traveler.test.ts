import { test, expect } from "bun:test";
import { Group, type Mesh, Vector3 } from "three";
import { traveler } from "./traveler";

test("the stance foot stays down as the other knee lifts and arms swing in opposition", () => {
  const actor = traveler(new Group());
  const foot = (side: string) =>
    actor.root.getObjectByName(`${side} shoe`)?.getWorldPosition(new Vector3()) as Vector3;
  const step = (phase: number) => actor.pose(phase + 0.01, 0, 0, 1, 0, 1, phase * Math.PI);
  step(0);
  expect(foot("left").z - foot("right").z).toBeGreaterThan(0.67);
  expect(actor.hands()[0].z).toBeLessThan(actor.hands()[1].z);
  step(0.5);
  expect(foot("left").y).toBeCloseTo(0.08, 1);
  expect(foot("right").y).toBeGreaterThan(0.24);
  step(1);
  expect(foot("right").z - foot("left").z).toBeGreaterThan(0.67);
  expect(actor.hands()[0].z).toBeGreaterThan(actor.hands()[1].z);
  step(1.5);
  expect(foot("right").y).toBeCloseTo(0.08, 1);
  expect(foot("left").y).toBeGreaterThan(0.24);
});

test("scarf follows a turn with lag and keeps its cut length at different frame rates", () => {
  for (const fps of [24, 60, 120]) {
    const actor = traveler(new Group());
    const ribbon = actor.root.getObjectByName("scarf") as Mesh;
    const pos = ribbon.geometry.getAttribute("position");
    function sample(i: number) {
      return ribbon.localToWorld(
        new Vector3()
          .fromBufferAttribute(pos, i * 2)
          .lerp(new Vector3().fromBufferAttribute(pos, i * 2 + 1), 0.5),
      );
    }
    const tip = () => sample(14).sub(sample(0));
    for (let i = 0; i < fps * 2; i++) {
      const turned = i >= fps;
      if (turned) actor.root.position.x += 4 / fps;
      else actor.root.position.z += 4 / fps;
      actor.pose(i / fps, 0, turned ? Math.PI / 2 : 0, 1, 0, 1, (i * 13) / fps);
      if (i === fps) expect(tip().z).toBeLessThan(-0.88);
    }
    expect(tip().x).toBeLessThan(-1.5);
    let len = 0;
    for (let i = 1; i <= 14; i++) len += sample(i).distanceTo(sample(i - 1));
    expect(len).toBeCloseTo(2.08, 4);
  }
});
