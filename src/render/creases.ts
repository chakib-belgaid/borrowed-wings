import * as T from "three";
import { type Sheet, type Point, vec } from "./paper";
import { range } from "../simulation/terrain";

export type Joint = { matrix: T.Matrix4 };
export const X: Point = [1, 0, 0],
  Z: Point = [0, 0, 1];
export function between(a: Point, b: Point): Point {
  return [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
}
type Panel = { start: number; end: number; joint: Joint };

// Each cut of the paper belongs to exactly one rigid panel. Record ranges
// while building the sheet so instances, foil, normals and shadows use the
// very same folds. Every pose starts from the unmodified open mesh.
export class Creases {
  private bends: ((amount: number) => void)[] = [];
  private ranges = new Map<Sheet, Panel[]>();
  private last = 1;
  hinge(pivot: Point, axis: Point, angle: number, from: number, to: number, parent?: Joint) {
    const matrix = new T.Matrix4(),
      unit = vec(axis).normalize(),
      pin = vec(pivot),
      delta = new T.Vector3();
    this.bends.push((amount) => {
      matrix.makeRotationAxis(unit, angle * (1 - range(amount, from, to)));
      delta.copy(pin).applyMatrix4(matrix).negate().add(pin);
      matrix.setPosition(delta);
      if (parent) matrix.premultiply(parent.matrix);
    });
    return { matrix };
  }
  // Opposed folds keep the cap level while both halves swing apart.
  accordion(p: Point, h: number, from: number, to: number, parent?: Joint, axis: Point = X) {
    const at = (k: number): Point => [p[0], p[1] + h * k, p[2]];
    const lower = this.hinge(p, axis, -1.47, from, to, parent);
    const upper = this.hinge(at(0.5), axis, 2.94, from, to, lower);
    const cap = this.hinge(at(1), axis, -1.47, from, to, upper);
    return { lower, upper, cap };
  }
  mark(joint: Joint, ...sheets: Sheet[]) {
    for (const s of sheets) {
      let panels = this.ranges.get(s);
      if (!panels) {
        panels = [];
        this.ranges.set(s, panels);
      }
      const last = panels.at(-1),
        start = last?.end ?? 0;
      if (s.vertexCount > start) panels.push({ start, end: s.vertexCount, joint });
    }
  }
  bind(s: Sheet, geometry: T.BufferGeometry) {
    const parts = this.ranges.get(s);
    if (!parts) return;
    const pos = geometry.getAttribute("position"),
      normal = geometry.getAttribute("normal");
    const rest = pos.array.slice(),
      face = normal.array.slice(),
      v = new T.Vector3();
    this.bends.push((amount) => {
      if (amount === 1) {
        pos.array.set(rest);
        normal.array.set(face);
      } else
        for (const { start, end, joint } of parts) {
          for (let i = start; i < end; i++) {
            v.fromArray(rest, i * 3).applyMatrix4(joint.matrix);
            pos.setXYZ(i, v.x, v.y, v.z);
            v.fromArray(face, i * 3).transformDirection(joint.matrix);
            normal.setXYZ(i, v.x, v.y, v.z);
          }
        }
      pos.needsUpdate = normal.needsUpdate = true;
    });
  }
  pose(amount: number) {
    if (this.last === amount) return;
    this.last = amount;
    for (const move of this.bends) move(amount);
  }
}
