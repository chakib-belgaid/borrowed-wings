import { Creases, between, Z } from "./creases";
import { windLock } from "./moon";
import * as T from "three";
import { group, Sheet, foil, TAU, type Point, paper, random, lerp, stroke } from "./paper";
import { type Towers, hub, rise, ledge, spanEnd } from "../simulation/spreads";
import { mix, range, smooth } from "../simulation/terrain";
import { mountains, ring, slab, halo, drum, pine, ice, gold, motes, bunting } from "./popups";

function stairs(parent: T.Group) {
  const turn = group(parent, hub);
  const c = new Sheet(0.63),
    t = new Sheet(0.78);
  const stepCount = 22;
  const bottom = new Sheet(0.41);
  for (let i = 0; i < stepCount; i++) {
    const u = i / stepCount,
      x = 5 + u * 8,
      h = ((i + 1) * rise) / stepCount;
    slab(c, x + 0.175, h, 0, 0.389, 0.39, 3.37, i % 2 ? 0xefd498 : 0xffe6be);
    slab(t, x + 0.008, h + 0.006, 0, 0.07, 0.07, 3.39, gold);
    for (const s of [-1, 1]) {
      slab(c, x + 0.175, h + 0.064, s * 1.6, 0.393, 0.26, 0.15, 0x765034);
      if (i % 4 === 0) {
        c.rod([x, h - 0.82, s * 1.57], [x, h + 0.68, s * 1.57], 0.082, 0.054, pine, 6);
        t.rod([x, h + 0.59, s * 1.57], [x, h + 0.82, s * 1.57], 0.136, 0.032, gold, 6);
      }
    }
  }
  for (const s of [-1, 1]) {
    const a: Point = [4.81, -0.19, s * 1.53],
      b: Point = [13, rise - 0.15, s * 1.53];
    bottom.quad(a, b, [13, rise - 1.24, s * 1.53], [4.81, -1.28, s * 1.53], 0x293950);
    for (let i = 0; i < 12; i++) {
      const lo = lerp(a, b, i / 12),
        hi = lerp(a, b, (i + 1) / 12),
        m = lerp(lo, hi, 0.5);
      t.tri(lo, hi, [m[0], m[1] - 0.72, m[2] + s * 0.03], i % 2 ? gold : 0x9b4322);
    }
    t.rod([5, 0.43, s * 1.56], [13, rise + 0.43, s * 1.56], 0.038, 0.036, gold);
  }
  slab(c, 14, rise, 0, 2.1, 0.46, 3.46, ice);
  slab(c, 14, rise - 0.44, 0, 2.12, 0.51, 3.54, pine);
  slab(t, 14.95, rise + 0.014, 0, 0.22, 0.11, 3.47, gold);
  for (const s of [-1, 1])
    t.rod([13.52, rise + 0.035, 0.67 * s], [14.45, rise + 0.035, 0], 0.061, 0.062, 0xaf551f);
  c.mesh(turn);
  bottom.mesh(turn);
  t.mesh(turn, foil);
  return turn;
}

function pagoda(rig: Creases, p: Sheet, t: Sheet, x: number, y: number, z: number, r: number, n: number) {
  const pt = (a: number, h: number, l: number) => ring(x, y + h, z, l * r, a);
  p.rod([x, -1.89, z], [x, y, z], r * 0.72, r * 0.91, 0x384867, 9);
  const base = rig.hinge([x, -1.89, z], Z, -1.36, 0, 0.32);
  rig.mark(base, p, t);
  let parent = base;
  for (let j = 0; j < n; j++) {
    const h = j * r * 0.84,
      size = 1 - 0.133 * j;
    const floor = (a: number, b: number, l: number) => pt(a, h + r * b, l * size);
    const delay = j * 0.117;
    const { lower, upper, cap } = rig.accordion(
      floor(0, 0, 0),
      r * 0.84,
      0.09 + delay,
      0.48 + delay,
      parent,
    );
    parent = cap;
    // The second half of a wall returns the next storey to level.
    const tint = j % 2 ? 0x99351f : 0x603024;
    p.rod(floor(0, 0, 0), floor(0, 0.42, 0), 0.64 * r * size, 0.608 * r * size, tint, 8, 0);
    t.rod(floor(0, 0.385, 0), floor(0, 0.42, 0), 0.618 * r * size, 0.618 * r * size, gold, 8, 0);
    rig.mark(lower, p, t);
    p.rod(floor(0, 0.42, 0), floor(0, 0.84, 0), 0.608 * r * size, 0.54 * r * size, tint, 8, 0);
    rig.mark(upper, p);
    // Keep the radial eaves pinned to a solid ridge while they turn.
    p.rod(floor(0, 0.82, 0), floor(0, 1.016, 0), 0.39 * r * size, 0.317 * r * size, 0x732f1d, 16, 0);
    t.rod(floor(0, 0.947, 0), floor(0, 0.98, 0), 0.357 * r * size, 0.348 * r * size, gold, 16, 0);
    rig.mark(cap, p, t);
    for (let i = 0; i < 32; i++) {
      const roof = (k: number, l: number) =>
        floor((k * TAU) / 32, 0.66 + 0.44 * (1 - l) + l * (k % 4 === 0 ? 0.104 : 0), l);
      const a = roof(i, 1.15),
        b = roof(i + 1, 1.15);
      p.quad(a, b, roof(i + 1, 0.31), roof(i, 0.31), i % 2 ? 0x17455a : 0x20344c);
      t.rod(a, b, 0.055, 0.05, gold, 4);
      if (!(i % 4)) {
        const d: Point = [a[0], a[1] - 0.47, a[2]];
        t.rod(a, d, 0.018, 0.036, 0xe99228);
        p.rod(d, [d[0], d[1] - 0.36, d[2]], 0.145, 0.165, 0xfd5817, 8);
      }
      const pin = roof(i, 0.31);
      const edge = rig.hinge(
        pin,
        between(pin, roof(i + 1, 0.31)),
        1.71,
        delay + 0.315 + 0.065 * Math.sin((i * Math.PI) / 16),
        delay + 0.75,
        cap,
      );
      rig.mark(edge, p, t);
      if (i % 2 === 0) {
        const u = ((i + 0.5) * TAU) / 32;
        t.rod(floor(u, 0.093, 0.633), floor(u, 0.38, 0.619), 0.047 * r, 0.047 * r, 0xffac37, 4);
        rig.mark(lower, t);
      }
    }
  }
  t.rod(pt(0, r * (n * 0.84 + 0.19), 0), pt(0, r * (n * 0.84 + 1.17), 0), r * 0.12, 0.02, gold, 8);
  rig.mark(parent, t);
}

function skyline(root: T.Group) {
  mountains(root, true);
  const c = new Sheet(0.28),
    trim = new Sheet();
  const rig = new Creases();
  const rng = random(827);
  for (const [x, y, z, r, n] of [
    [-25, 3, -14, 3.6, 3],
    [0.5, 2, -19, 4.2, 3],
    [13, 1, -17, 2.8, 2],
    [26, 1, -13, 3.6, 3],
    [-27, 0.3, 12, 2.5, 2],
    [15, 1, 16, 2.46, 2],
    [30, -0.4, 8, 2.46, 1],
  ]) {
    pagoda(rig, c, trim, x, y, z, r, n);
  }
  const clouds = new Sheet(0.27);
  for (let i = 0; i < 168; i++) {
    const x = (rng() - 0.5) * 61,
      z = (rng() - 0.5) * 42,
      r = 1.1 + 3.36 * rng(),
      h = -1.52 + rng() * 0.57;
    const color = i % 3 === 0 ? 0xcbbec3 : 0xadabc1;
    const rim: Point[] = Array.from({ length: 16 }, (_, i) =>
      ring(x, h - 0.41, z, r * (i % 2 ? 1 : 0.91), (TAU * i) / 16),
    );
    clouds.fan([x, h + 0.42, z], rim, color, 0.25);
    for (let k = 0; k < 16; k++) {
      clouds.tri(rim[k], rim[(k + 1) % 16], [x, -2.36, z], 0x615e8e);
    }
  }
  slab(clouds, 0, -1.85, 0, 61.5, 0.4, 43, 0x697e9d);
  for (const [x, z, r] of [
    [22, 0, 6.6],
    [27, 1.3, 5.9],
    [25, 4.7, 4.2],
    [27, -5.7, 5.1],
    [20, 5, 4.4],
  ]) {
    const brim = Array.from({ length: 20 }, (_, j) =>
      ring(x, -1.47, z, r * (j % 2 ? 0.91 : 1), (j * TAU) / 20),
    );
    clouds.fan([x, -0.71, z], brim, 0xb4a7c7, 0.24);
    for (let i = 0; i < brim.length; i++)
      clouds.tri(brim[i], brim[(i + 1) % brim.length], [x, -2.36, z], 0x525678);
  }
  clouds.mesh(root);
  pagoda(rig, c, trim, 28.27, 5.2, -5.8, 2.37, 2);
  rig.bind(c, c.mesh(root).geometry);
  rig.bind(trim, trim.mesh(root, foil).geometry);
  bunting(root, [-25, 8, -14], [0.5, 9, -19], 3.7);
  bunting(root, [0.5, 9, -19], [26, 8, -13], 3.1);
  bunting(root, [26, 8, -13], [25, 10, 0], 2.42);
  // Lanterns folded around six ribs. A short tassel hangs below each light.
  const lanterns = group(root);
  const frame = new Sheet(),
    light = new Sheet(),
    caps = new Sheet();
  for (let i = 0; i < 63; i++) {
    const x = (rng() - 0.5) * 54,
      z = (rng() - 0.5) * 43;
    if (Math.abs(z) < 6.13) continue;
    const y = (z > 0 ? 10 : 1) + rng() ** 1.4 * 10,
      k = 0.21 + rng() * 0.42;
    const pt = (h: number, r: number, j: number): Point => ring(x, y + k * h, z, k * r, (j * TAU) / 8);
    for (let j = 0; j < 8; j++) {
      light.quad(
        pt(-1, 0.58, j),
        pt(-1, 0.58, j + 1),
        pt(0.89, 0.82, j + 1),
        pt(0.89, 0.82, j),
        j % 2 ? 0xffab44 : 0xffcd6e,
      );
      frame.rod(pt(-1, 0.58, j), pt(0.89, 0.82, j), 0.012, 0.013, 0xb94021, 3);
      light.tri(pt(0.89, 0.82, j), pt(0.89, 0.82, j + 1), pt(1.33, 0, 0), 0xff722c);
    }
    caps.rod(pt(-1.16, 0, 0), pt(-1, 0, 0), 0.58 * k, 0.6 * k, 0xc84812, 8);
    caps.rod(pt(-1, 0, 0), pt(-1.97, 0, 0), 0.088 * k, 0.016, 0xe88b23, 6);
  }
  const glow = paper.clone();
  glow.emissive.set(0xff6310);
  glow.emissiveIntensity = 0.83;
  light.mesh(lanterns, glow);
  caps.mesh(lanterns);
  frame.mesh(lanterns);
  return { lanterns, rig };
}

function base(parent: T.Group) {
  const wall = new Sheet(0.43),
    trim = new Sheet(0.58);
  drum(wall, trim, hub, 0, 0, 5.22, 2.56, 0x2d4555);
  drum(wall, trim, 20, rise, 0, 6.21, 7.36, 0x274262);

  for (let j = 0; j < 8; j++) {
    const a = (j * TAU) / 8;
    trim.tri(
      ring(hub, 0.04, 0, 4.55, a),
      ring(hub, 0.04, 0, 3.55, a + 0.086),
      ring(hub, 0.04, 0, 3.55, a - 0.086),
      j === 0 ? 0xd94417 : 0xaf7025,
    );
  }
  wall.rod([hub - 3.42, 0, -2.3], [hub - 3.42, 3.57, -2.3], 0.19, 0.114, pine, 8);
  for (const y of [0.12, 0.39, 2.91, 3.35])
    trim.rod([hub - 3.42, y, -2.3], [hub - 3.42, y + 0.11, -2.3], 0.21, 0.2, gold, 8);
  wall.mesh(parent);
  trim.mesh(parent, foil);
}

// Quadrants of the red sheet hinge into the wind. When reclaimed they
// flatten to the same diamond, then open into a corrugated footbridge.
function spinner(parent: T.Group) {
  const sheet = group(parent);
  const pieces = Array.from({ length: 4 }, (_, j) => {
    const vane = group(sheet);
    vane.rotation.z = (j * Math.PI) / 2;
    const paper = new Sheet(0.72),
      edge = new Sheet();
    const a: Point = [0, 0, 0],
      b: Point = [1.74, 0, 0],
      c: Point = [0, 1.74, 0],
      d: Point = [0.87, 0.87, 0.084];
    paper.tri(a, b, d, j % 2 ? 0xda250f : 0xfa401d).tri(a, d, c, 0xba1710);
    stroke(edge, [0, 0, 0.025], [0.87, 0.87, 0.114], 0.046, gold, 0.3);
    paper.mesh(vane);
    edge.mesh(vane, foil);
    const flap = group(vane);
    flap.position.set(0.87, 0.87, 0.084);
    flap.rotation.z = -Math.PI * 0.25;
    const joint = group(flap);
    const fold = new Sheet(),
      golden = new Sheet();
    fold
      .tri([-1.23, 0, 0], [1.23, 0, 0], [1.16, 2.03, 0.19], j % 2 ? 0xff6524 : 0xf33b17)
      .tri([-1.23, 0, 0], [1.16, 2.03, 0.19], [-0.96, 1.05, 0.59], 0xffaf39);
    stroke(golden, [1.16, 2.03, 0.22], [1.12, 0, 0.01], 0.045, gold);
    fold.mesh(joint);
    golden.mesh(joint, foil);
    return joint;
  });
  const button = new Sheet();
  button.rod([0, 0, 0.21], [0, 0, 0.58], 0.32, 0.19, gold, 8);
  button.mesh(sheet, foil);
  const leaves = Array.from({ length: 24 }, (_, j) => {
    const part = group(parent);
    const shape = new Sheet(),
      lines = new Sheet();
    const a: Point = [-0.02, 0.02, 0],
      b: Point = [0.281, -0.028, 0];
    for (const s of [-1, 1]) {
      const u: Point = [-0.02, 0.028, s * 1.04],
        v: Point = [0.277, -0.024, s * 1.05],
        tip: Point = [0.36, -0.17, s * 1.41];
      shape
        .tri(a, u, b, 0xe93611, j % 2 ? 0.91 : 1.04)
        .tri(b, u, v, 0xff481b)
        .tri(v, u, tip, 0xc02613);
      lines.tri(a, [0.247, 0.015, s * 1.05], [0.21, 0.023, s * 0.96], gold);
    }
    lines.quad(
      [-0.02, 0.038, 0.06],
      [0.28, 0.01, 0.06],
      [0.28, 0.01, -0.06],
      [-0.02, 0.038, -0.06],
      gold,
    );
    shape.mesh(part);
    lines.mesh(part, foil);
    return part;
  });
  return (q: Towers) => {
    const t = q.time,
      w = smooth(q.wheel),
      span = q.bridge,
      pre = range(span, 0, 0.26);
    const close = mix(0.244, 0.875, w);
    const f = 1 - range(span, 0.14, 0.29);
    sheet.visible = f > 0.001;
    sheet.scale.setScalar(close * f);
    sheet.rotation.z = -q.socket * 8 + Math.PI * 0.25 + 0.22 * w * Math.sin(q.time * 2.9);
    sheet.rotation.x = -0.19 * (1 - w) - 0.72 * w - 1.12 * pre;
    sheet.position.set(
      mix(mix(q.x - 0.75, hub - 3.42, w), spanEnd, pre),
      mix(mix(q.height + 1.68 + 0.12 * Math.sin(t * 2), 3.37, w), rise + 0.13, pre),
      mix(mix(q.z - 0.41, -2, w), 0, pre),
    );
    for (const [i, p] of pieces.entries()) p.rotation.x = mix(-2.87, 0.37 + i * 0.022, w);
    const k = range(span, 0.19, 1);
    for (const [j, l] of leaves.entries()) {
      const u = j / leaves.length;
      const a = range(k, u * 0.85, u * 0.85 + 0.15);
      l.visible = a > 0.001;
      l.position.set(mix(spanEnd, ledge, u), rise + 0.07 + 0.011 * (j % 2), 0);
      l.rotation.z = 1.38 * (1 - a);
      l.scale.set(a, 1, a);
    }
  };
}
export function makeTowers(parent: T.Group) {
  const { lanterns, rig } = skyline(parent);
  base(parent);
  const flight = stairs(parent),
    mechanism = windLock(parent),
    wheel = spinner(parent),
    lights = motes(parent, 324, true);
  const guides = new Sheet();
  halo(guides, 14.62, rise + 0.088, 0, 0.82, 0.18, gold);
  for (let j = 0; j < 12; j++) {
    const r = mix(8, 14, j / 12);
    guides.tri([r, rise + 0.07, -0.174], [r, rise + 0.07, 0.174], [r + 0.34, rise + 0.066, 0], gold);
  }
  const path = guides.mesh(parent, new T.MeshBasicMaterial({ color: 0xffd26c, side: T.DoubleSide }));
  return (g: Towers, unfold = 1) => {
    rig.pose(unfold);
    flight.rotation.y = -g.angle;
    mechanism(g, unfold);
    wheel(g);
    lights(g.time);
    lanterns.position.y = Math.sin(g.time * 0.63) * 0.54;
    path.visible = g.matched && g.bridge === 0;
  };
}
