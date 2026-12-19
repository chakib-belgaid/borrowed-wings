import { test, expect } from "bun:test";
import { Vector3 } from "three";
import { Creases, X } from "./creases";
import { Sheet } from "./paper";

test("joined wall panels stay attached, keep their cut dimensions and return on the same arc", () => {
  const rig = new Creases(),
    sheet = new Sheet();
  const { lower, upper, cap } = rig.accordion([0, 0, 0], 4, 0, 1);
  sheet.quad([0, 0, 0], [1, 0, 0], [1, 2, 0], [0, 2, 0], 0xffffff);
  rig.mark(lower, sheet);
  sheet.quad([0, 2, 0], [1, 2, 0], [1, 4, 0], [0, 4, 0], 0xffffff);
  rig.mark(upper, sheet);
  const roof = rig.hinge([0, 4, 0], X, 1.48, 0.5, 1, cap);
  sheet.tri([0, 4, 0], [1, 4, 0], [0, 4, 2], 0xff8811);
  rig.mark(roof, sheet);
  const geometry = sheet.geometry(),
    a = geometry.getAttribute("position");
  const vertex = (i: number) => new Vector3().fromBufferAttribute(a, i);
  const original = a.array.slice();
  rig.bind(sheet, geometry);
  for (const k of [1, 0.75, 0.5, 0.25, 0, 0.25, 0.5, 0.75, 1]) {
    rig.pose(k);
    expect(vertex(5).distanceTo(vertex(6))).toBeLessThan(1e-5);
    expect(vertex(11).distanceTo(vertex(12))).toBeLessThan(1e-5);
    expect(vertex(0).distanceTo(vertex(5))).toBeCloseTo(2, 5);
    expect(vertex(6).distanceTo(vertex(11))).toBeCloseTo(2, 5);
    expect(vertex(12).distanceTo(vertex(14))).toBeCloseTo(2, 5);
    expect(vertex(12).z).toBeCloseTo(0, 5);
    if (k === 0.5) expect(vertex(5).z).toBeLessThan(-1);
  }
  expect(a.array).toEqual(original);
});
