import { Creases, between, Z } from "./creases";
import * as T from "three";
import { group, Sheet, foil, TAU, type Point, lerp, random } from "./paper";
import { mix } from "../simulation/terrain";
export const gold = 0xffbd4e;
export const ochre = 0xc07520;
export const ice = 0xfff0cc;
export const pine = 0x143d43;

export function ring(x: number, y: number, z: number, r: number, a: number): Point {
  return [x + r * Math.cos(a), y, z + r * Math.sin(a)];
}
export function slab(
  p: Sheet,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  l: number,
  tint: number,
) {
  const pt = (s: number, n: number, t = 0): Point => [x + (s * w) / 2, y - t * h, z + (n * l) / 2];
  p.quad(pt(-1, -1), pt(-1, 1), pt(1, 1), pt(1, -1), tint);
  for (const s of [-1, 1]) {
    p.quad(pt(s, -1), pt(s, 1), pt(s, 1, 1), pt(s, -1, 1), tint, 0.94);
    p.quad(pt(-1, s), pt(1, s), pt(1, s, 1), pt(-1, s, 1), tint, 0.74);
  }
  p.quad(pt(-1, -1, 1), pt(1, -1, 1), pt(1, 1, 1), pt(-1, 1, 1), tint, 0.82);
}

export function halo(
  p: Sheet,
  x: number,
  y: number,
  z: number,
  r: number,
  w: number,
  c = gold,
  n = 56,
  dash = 0,
) {
  for (let i = 0; i < n; i++) {
    const a = (TAU * i) / n,
      b = (TAU * (i + 1 - dash)) / n;
    p.quad(ring(x, y, z, r, a), ring(x, y, z, r, b), ring(x, y, z, r - w, b), ring(x, y, z, r - w, a), c);
  }
}

// Concentric layers of scored card form the raised plinths.
export function drum(
  p: Sheet,
  trim: Sheet,
  x: number,
  y: number,
  z: number,
  r: number,
  deep: number,
  tint = 0x307278,
) {
  const rng = random(Math.round(31 * r));
  const n = 48;
  const layers = [0, 0.14, 0.24, 0.31, 0.52, 0.65, 0.79, 0.92, 1.15, 1.61, deep];
  const radii = [1, 1.012, 0.98, 0.977, 1.02, 1.024, 0.985, 0.99, 1, 0.95, 0.76];
  const colors = [ice, ochre, 0xfbc45c, 0x758578, 0xd19b56, tint, 0x1d343c, tint, 0x436568, tint];
  for (let i = 0; i < n; i++) {
    const at = (k: number, j: number): Point =>
      ring(x, y - layers[j], z, r * (radii[j] + (j > 6 && k % 2 ? 0.018 : 0)), (TAU * k) / n);
    p.tri([x, y, z], at(i, 0), at(i + 1, 0), i % 2 ? 0xffe6ab : 0xffe8ba, 0.9 + rng() * 0.07);
    for (let j = 1; j < layers.length; j++) {
      const a = at(i, j - 1),
        b = at(i + 1, j - 1),
        c = at(i + 1, j),
        d = at(i, j);
      const mat = j === 3 ? trim : p;
      mat.quad(a, b, c, d, colors[j - 1], j < 7 ? 1 : 0.7 + rng() * 0.39);
      if (j === 10 && !(i % 3)) {
        trim.tri(a, b, lerp(lerp(a, d, 0.42), lerp(b, c, 0.42), 0.5), ochre, 0.8);
      }
    }
  }
  halo(trim, x, y + 0.012, z, r * 0.95, 0.075, ochre);
  halo(trim, x, y + 0.013, z, r * 0.88, 0.04, ochre, 48, 0.21);
  halo(trim, x, y + 0.017, z, r * 0.24, 0.048, ochre);
}
export function gate(parent: T.Group, x: number, y: number, z: number, size = 1) {
  const rig = new Creases(),
    p = new Sheet(0.55),
    t = new Sheet();
  const pt = (a: number, b: number, c: number): Point => [x + a * size, y + b * size, z + c * size];
  const { lower, upper, cap } = rig.accordion([x, y, z], 4.76 * size, 0.08, 0.68, undefined, Z);
  for (const s of [-1, 1]) {
    const ankle = pt(0, 0, s * 1.93),
      joint = pt(0, 2.38, s * 1.89),
      head = pt(0, 4.76, s * 1.85);
    p.rod(ankle, joint, 0.21 * size, 0.178 * size, 0x99351c, 8, 0);
    p.rod(ankle, pt(0, 0.4, s * 1.93), 0.34 * size, 0.25 * size, pine, 8);
    t.rod(pt(0, 2.29, s * 1.89), joint, 0.211 * size, 0.213 * size, gold, 8);
    rig.mark(lower, p, t);
    p.rod(joint, head, 0.178 * size, 0.146 * size, 0x99351c, 8, 0);
    rig.mark(upper, p);
    for (const h of [0.46, 3.54, 4.22]) {
      t.rod(
        pt(0, h, s * (1.93 - h * 0.018)),
        pt(0, h + 0.155, s * (1.93 - h * 0.018)),
        0.24 * size,
        0.242 * size,
        gold,
        8,
      );
      rig.mark(h < 2 ? lower : upper, t);
    }
    for (let j = 0; j < 4; j++) {
      const u = j * 0.82,
        v = u + 0.82;
      const roof = (a: number, b: number, c = 0) => pt(a, 4.26 + (b / 3.3) ** 3 * 0.51 + c, s * b);
      const a = pt(0, 4.82, s * u),
        b = pt(0, 4.82, s * v);
      for (const side of [-1, 1]) {
        const hinge = rig.hinge(a, between(a, b), side * s * 1.91, 0.405, 0.972, cap);
        const c = roof(side * 0.73, u),
          d = roof(side * 0.73, v);
        p.quad(c, d, b, a, side < 0 ? 0x215257 : pine);
        t.rod(c, d, 0.06 * size, 0.06 * size, gold);
        rig.mark(hinge, p, t);
      }
      t.rod(a, b, 0.078 * size, 0.078 * size, ochre);
      rig.mark(cap, t);
    }
    const a = pt(-0.32, 3.55, s * 2.15),
      b = pt(-0.32, 2.1, s * 2.15);
    p.rod(a, b, 0.027, 0.02, ochre);
    p.rod(lerp(a, b, 0.48), lerp(a, b, 0.89), 0.25 * size, 0.214 * size, 0xe04417, 8);
    t.rod(b, lerp(a, b, 0.89), 0.11, 0.22, gold);
    rig.mark(rig.hinge(a, Z, -1.47, 0.62, 0.94, cap), p, t);
  }
  slab(p, x, y + 4.32 * size, z, 0.53 * size, 0.35 * size, 6.45 * size, 0xaa3e19);
  slab(p, x, y + 3.68 * size, z, 0.32 * size, 0.18 * size, 5.63 * size, 0xcc4a1f);
  for (let i = 0; i <= 6; i++) {
    const a = (i / 6 - 0.5) * 3.3;
    const k = 3.48 - 0.21 * Math.cos(a);
    const q = pt(-0.18, k, a);
    if (i > 0) t.rod(pt(-0.18, 3.48 - 0.21 * Math.cos(a - 0.55), a - 0.55), q, 0.024, 0.024, ochre);
    if (i % 2) p.tri(q, pt(-0.2, k - 0.6, a - 0.25), pt(-0.18, k - 0.5, a + 0.14), ice);
  }
  rig.mark(cap, p, t);
  rig.bind(p, p.mesh(parent).geometry);
  rig.bind(t, t.mesh(parent, foil).geometry);
  return (amount: number) => rig.pose(amount);
}

// Keep the binding visible around the basin and both sets of towers.
export function mountains(parent: T.Group, dusk: boolean) {
  const m = new Sheet(0.19),
    edges = new Sheet(0.4),
    rng = random(dusk ? 530 : 192);
  const palette = dusk
    ? [0x26415d, 0x394263, 0x65607c, 0x40687b]
    : [0x387465, 0x216961, 0x629277, 0x175061];
  for (let i = 0; i < 42; i++) {
    const a = (TAU * i) / 42;
    const x = 34 * Math.cos(a),
      z = 28 * Math.sin(a);
    const v = dusk ? 3 + rng() * 6 : 2.5 + rng() * 6;
    const h = v * (z > 12 ? 0.39 : 1);
    const l = 2.48 + rng() * 3.24;
    const peak: Point = [x + (0.5 - rng()) * 4, h, z];
    if (!dusk && z > 19 && Math.abs(x) < 12) continue;
    const toe = (t: number): Point => ring(x, -2.16, z, l * (t % 2 ? 0.88 : 1), (t * TAU) / 22);
    for (let j = 0; j < 22; j++) {
      const b = toe(j),
        c = toe(j + 1);
      m.tri(peak, b, c, palette[i % 4], j % 2 ? 0.72 : 1.04);
      const d = lerp(peak, b, 0.13 + 0.075 * (j % 3)),
        e = lerp(peak, c, 0.125 + 0.076 * ((j + 1) % 3));
      d[1] += 0.04;
      e[1] += 0.04;
      m.tri(peak, d, e, dusk ? 0xe9c5ba : 0xc2ceb1, j % 2 ? 0.75 : 1.05);
      if (j % 4 === 0) edges.tri(peak, b, lerp(b, c, 0.057), 0xc88641, 0.56);
    }
  }
  m.mesh(parent);
  edges.mesh(parent, foil);
}
export function motes(parent: T.Group, count: number, dusk = false) {
  const rng = random(249);
  const dummy = new T.Object3D();
  const glints = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({ color: dusk ? 0xffcf6e : 0xffeca3 }),
    count,
  );
  const seeds = Array.from({ length: count }, () => [rng(), rng(), rng(), rng()]);
  parent.add(glints);
  glints.frustumCulled = false;
  return (t: number, y = 0) => {
    for (const [i, [a, b, c, k]] of seeds.entries()) {
      dummy.position.set(
        (a - 0.5) * 54 + Math.sin(k * 17 + t),
        y + 9 * b ** 2 + 0.55 * Math.cos(k * 10 + t * 0.67),
        (c - 0.5) * 36,
      );
      dummy.scale.setScalar((0.016 + k * 0.046) * (0.54 + 0.46 * Math.sin(k * 93 + t * 2)));
      dummy.updateMatrix();
      glints.setMatrixAt(i, dummy.matrix);
    }
    glints.instanceMatrix.needsUpdate = true;
  };
}
export function bunting(parent: T.Group, from: Point, to: Point, drop = 2.2) {
  const line = new Sheet(),
    trim = new Sheet();
  const o = group(parent);
  const point = (t: number): Point => [
    mix(from[0], to[0], t),
    mix(from[1], to[1], t) - drop * 4 * t * (1 - t),
    mix(from[2], to[2], t),
  ];
  for (let i = 0; i < 22; i++) {
    const a = point(i / 22),
      b = point((i + 1) / 22);
    line.rod(a, b, 0.021, 0.022, pine);
    if (i % 2) {
      const p = lerp(a, b, 0.8),
        c = lerp(a, p, 0.5);
      const bottom: Point = [c[0] + 0.13, c[1] - 0.59 - 0.34 * Math.sin(i), c[2] + 0.16];
      const edge = lerp(bottom, c, 0.13);
      line.tri(a, p, bottom, i % 3 === 0 ? 0xd93520 : i % 4 === 1 ? 0xf9ae35 : ice);
      trim.rod(lerp(a, edge, 0.22), lerp(p, edge, 0.22), 0.013, 0.014, gold);
    }
  }
  line.mesh(o);
  trim.mesh(o, foil);
  return o;
}
