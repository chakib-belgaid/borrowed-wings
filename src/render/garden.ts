import * as T from "three";
import { waterfall } from "./waterfall";
import { group, Sheet, foil, TAU, type Point, paper, random, lerp } from "./paper";
import { flowers, type Garden, jetty, spillway } from "../simulation/spreads";
import { clamp, mix, range, smooth } from "../simulation/terrain";
import { mountains, ring, slab, halo, drum, gate, pine, ice, gold, motes } from "./popups";

function pond(parent: T.Group) {
  const layer = group(parent),
    water = new Sheet(0.26);
  const rng = random(847);
  const cols = 68,
    rows = 54;
  let prev: Point[] = [];
  for (let j = 0; j <= rows; j++) {
    const line: Point[] = [];
    for (let i = 0; i <= cols; i++) {
      const x = 60 * (i / cols - 0.5) + (rng() - 0.5) * 0.49;
      const z = 43 * (j / rows - 0.5) + (rng() - 0.5) * 0.46;
      const p: Point = [x, (rng() - 0.5) * 0.086, z];
      line.push(p);
      if (i && j) {
        const a = prev[i - 1],
          b = prev[i],
          c = line[i - 1];
        const tint = new T.Color(0x115676)
          .lerp(
            new T.Color(0x35b9aa),
            clamp(
              0.34 +
                0.22 * Math.sin(z * 0.58 + Math.sin(x * 0.44)) +
                range(Math.max(Math.abs(x) / 30, Math.abs(z) / 21), 0.6, 0.94) * 0.54,
            ),
          )
          .getHex();
        water.tri(a, b, p, tint, 0.8 + rng() * 0.16).tri(p, c, a, tint, 0.87 + rng() * 0.17);
      }
    }
    prev = line;
  }
  const m = paper.clone();
  m.roughness = 0.38;
  m.metalness = 0.13;
  const surface = water.mesh(layer, m);
  surface.castShadow = false;
  const wall = new Sheet(0.17);
  slab(wall, 0, -0.17, 0, 59.9, 7.24, 42.96, 0x23687b);
  wall.mesh(layer);
  const marks = new Sheet();
  for (let i = 0; i < 1200; i++) {
    const x = (rng() - 0.5) * 59,
      z = (rng() - 0.5) * 42,
      w = 0.15 + rng() ** 4 * 1.41;
    const a: Point = [x, 0.072, z],
      b: Point = [x + w, 0.076, z - 0.034];
    marks.tri(
      a,
      b,
      [x + 0.32 * w, 0.073, z + 0.03],
      i % 6 === 0 ? 0xffffc4 : 0x84e2cf,
      0.61 + rng() * 0.51,
    );
  }
  const shine = marks.mesh(layer);
  shine.castShadow = false;
  const body = new Sheet();
  for (const d of [-1, 1]) {
    const spine: Point = [0.28, 0.035, 0],
      head: Point = [0.63, 0.02, 0],
      flank: Point = [0.21, 0, d * 0.19],
      tail: Point = [-0.43, 0.01, 0];
    body
      .tri(head, spine, flank, 0xff6821)
      .tri(spine, flank, tail, ice)
      .tri(spine, [0.019, 0.025, d * 0.16], [-0.17, 0.029, 0], 0xe04d16)
      .tri(tail, [-0.67, 0.02, d * 0.17], [-0.82, 0, 0], 0xffb257)
      .tri(spine, [0.02, 0.04, d * 0.34], [-0.05, 0.05, d * 0.079], ice);
  }
  const fish = new T.InstancedMesh(body.geometry(), paper, 31);
  fish.frustumCulled = false;
  layer.add(fish);
  const o = new T.Object3D();
  return (t: number, level: number) => {
    layer.position.y = level;
    shine.position.z = 0.14 * Math.sin(t * 0.64);
    shine.position.x = 0.25 * Math.sin(t * 0.54);
    for (let i = 0; i < fish.count; i++) {
      const a = (TAU * i) / 31 + t * 0.16;
      o.position.set(17 * Math.sin(a) + 5 * Math.sin(i), 0.084, 12 * Math.cos(a) + 4 * Math.cos(i));
      o.rotation.y = a + 0.12 * Math.sin(5.41 * t + i);
      o.scale.setScalar(0.68 + 0.28 * Math.sin(i * 28));
      o.updateMatrix();
      fish.setMatrixAt(i, o.matrix);
    }
    fish.instanceMatrix.needsUpdate = true;
  };
}

// Each petal has a central ridge, turned-back edges and a gold vein.
function petal(
  p: Sheet,
  t: Sheet,
  origin: Point,
  a: number,
  l: number,
  w: number,
  h: number,
  tint: number,
) {
  const pt = (d: number, s: number, y: number): Point => [
    origin[0] + l * d * Math.cos(a) - w * s * Math.sin(a),
    origin[1] + h * y,
    origin[2] + l * d * Math.sin(a) + w * s * Math.cos(a),
  ];
  const tip = pt(1, 0, 1.04),
    mid = pt(0.54, 0, 0.19),
    foot = pt(0, 0, 0);
  for (const s of [-1, 1]) {
    const b = pt(0.39, s, 0.53),
      c = pt(0.78, 0.68 * s, 0.83),
      crease = pt(0.69, s * 0.31, 0.53);
    p.tri(foot, b, mid, tint, s === 1 ? 1.18 : 0.82)
      .tri(b, mid, crease, tint, 0.75)
      .tri(b, c, crease, tint, 0.98)
      .tri(c, crease, tip, tint, 1.29)
      .tri(mid, crease, tip, tint, 0.87);
    p.tri(c, b, pt(0.64, s * 0.93, 0.37), tint, 0.6);
  }
  t.tri(foot, mid, pt(0.53, 0.047, 0.227), gold).tri(tip, mid, pt(0.53, 0.047, 0.227), gold);
}
function pad(p: Sheet, t: Sheet, x: number, y: number, z: number, r: number, tint: number) {
  const n = 28;
  for (let j = 0; j < n; j++) {
    const a = (j * TAU) / n,
      b = ((j + 1) * TAU) / n;
    const f: Point = [x, y, z];
    const edge = (u: number, k: number) => ring(x, y + 0.09 * (k % 2), z, r * (k % 2 ? 0.94 : 1), u);
    const v = edge(a, j),
      w = edge(b, j + 1);
    p.tri(f, v, w, tint, j % 2 ? 0.78 : 1);
    p.quad(v, w, ring(x, y - 0.47, z, r * 0.77, b), ring(x, y - 0.47, z, r * 0.77, a), 0x22624e);
    t.tri(v, w, lerp(w, f, 0.023), 0xd6ac53);
    if (j % 2 === 0) t.tri(f, v, lerp(v, w, 0.057), 0xc9d979, 0.65);
  }
}
function lotus(parent: T.Group, i: number) {
  const { x, z } = flowers[i];
  const root = group(parent, x, 0, z);
  const base = new Sheet(0.65),
    trim = new Sheet();
  pad(base, trim, 0, 0.42, 0, 4.1, 0x629f65);
  halo(trim, 0, 0.518, 0, 2.38, 0.05, 0xffd469, 32, 0.17);
  for (let j = 0; j < 18; j++) {
    const a = (j * TAU) / 18;
    if (Math.cos(a) > 0.8) continue;
    const h = 0.29 + 1.14 * range(-Math.sin(a), -0.8, 1);
    petal(base, trim, ring(0, 0.37, 0, 2.49, a), a, 1.89, 0.81, h, [0xfa9575, 0xf57191, 0xffefd8][i]);
  }
  base.mesh(root);
  trim.mesh(root, foil);
  const sigil = new Sheet();
  const color = new T.MeshBasicMaterial({ color: 0xffe189, transparent: true, side: T.DoubleSide });
  for (let j = 0; j < 2; j++) halo(sigil, 0, 0.12, 0, 4.68 + j * 0.27, 0.045, ice, 64, 0.1);
  sigil.mesh(root, color).castShadow = false;
  return (g: Garden) => {
    root.position.y = g.level;
    const highlighted = (g.dock === -1 ? g.near : g.dock) === i;
    color.opacity = (highlighted ? 0.94 : 0.29) + 0.042 * Math.sin(4 * g.time);
  };
}
function beds(parent: T.Group) {
  const bank = group(parent);
  const blooms = new Sheet(0.78),
    trim = new Sheet(0.52),
    reeds = new Sheet(0.7);
  const rng = random(8421);
  for (let i = 0; i < 127; i++) {
    const x = (rng() - 0.5) * 56,
      z = (rng() - 0.5) * 40;
    if (z > 15 && Math.abs(x) < 6) continue;
    if (flowers.some((f) => Math.hypot(f.x - x, f.z - z) < 5.5) || (Math.abs(z) < 14 && Math.abs(x) < 23))
      continue;
    const r = 0.71 + rng() * 1.27;
    pad(blooms, trim, x, 0.073, z, r, 0x4c9474);
    if (i % 3 === 0) continue;
    for (let j = 0; j < 15; j++) {
      const a = j * 2.39;
      petal(
        blooms,
        trim,
        [x, 0.14, z],
        a,
        r * (1.09 - 0.048 * j),
        r * 0.32,
        r * (0.34 + 0.045 * j),
        i % 2 ? (j < 8 ? 0xeb6a91 : 0xffc7ba) : 0xffe9c6,
      );
    }
    trim.rod([x, 0.15, z], [x, r * 1.04, z], 0.05, r * 0.15, 0xfdb132, 6);
  }
  for (let i = 0; i < 121; i++) {
    const a = (TAU * i) / 121,
      x = Math.sin(a) * 31.4,
      z = Math.cos(a) * 22.88;
    if (z > 18 && Math.abs(x) < 8) continue;
    if (Math.abs(x) < 26 && Math.abs(z) < 17) continue;
    const h = (1.3 + 3.2 * rng()) * (0.62 + 0.39 * Math.sin(i * 0.32));
    for (let j = 0; j < 6; j++) {
      const u = j * 2.39,
        b: Point = [x + 0.24 * Math.cos(u), -1, z + 0.13 * Math.sin(u)],
        c: Point = [x + 0.37 * Math.cos(u), h * 0.53, z + 0.52 * Math.sin(u)];
      const tip: Point = [x + 1.65 * Math.cos(u), h * (0.67 + 0.44 * rng()), z + 1.2 * Math.sin(u)];
      const e: Point = [c[0] + 0.31, c[1] + 0.3, c[2] + 0.16];
      reeds.tri(b, c, e, 0x34716b).tri(c, e, tip, i % 4 === 0 ? 0xb7bd54 : 0x559878);
    }
  }
  blooms.mesh(bank);
  trim.mesh(bank, foil);
  reeds.mesh(parent);
  return bank;
}
function landing(parent: T.Group) {
  const card = new Sheet(0.4),
    trim = new Sheet();
  drum(card, trim, 22, 5.07, -7, 6.17, 7.37);
  slab(card, 18, 5.064, -7, 5.3, 0.55, 3.54, ice);
  for (const d of [-1, 1]) {
    slab(trim, 17.92, 5.083, -7 + d * 1.64, 5.19, 0.12, 0.08, gold);
    for (const x of [15.57, 17.36]) {
      card.rod([x, 0.1, -7 + d * 1.74], [x, 5.51, -7 + d * 1.74], 0.22, 0.13, pine, 7);
      trim.rod([x, 5.44, -7 + d * 1.74], [x, 5.67, -7 + d * 1.74], 0.18, 0.035, gold, 6);
    }
  }
  const fold = gate(parent, 20, 5.08, jetty.z, 1.11);
  card.mesh(parent);
  trim.mesh(parent, foil);
  return fold;
}

function raft(parent: T.Group) {
  // Every panel becomes a vertical pleat of the dam. The two high ends
  // fold flat and the gold leaf vein runs along the entire assembly.
  const sheet = group(parent),
    pieces = 18;
  const parts = Array.from({ length: pieces }, (_, i) => {
    const part = group(sheet),
      p = new Sheet(0.88),
      trim = new Sheet();
    const w = 0.207;
    const body = (d: number, s: number, h = 0): Point => [d * w, h + d * (i % 2 ? 1 : -1) * 0.067, s];
    const edge = body(-1, 0),
      tip = body(1, 0);
    for (const s of [-1, 1]) {
      const a = body(-1, 1.9 * s),
        b = body(1, 1.9 * s);
      p.tri(edge, tip, b, 0xe83911, i % 2 ? 1 : 0.86).tri(edge, a, b, i % 2 ? 0xc52717 : 0xff6631);
      trim.tri(body(-1, 0, 0.012), body(1, 1.43 * s, 0.013), body(1, 1.68 * s, 0.013), gold);
      trim.quad(
        body(-1, 1.82 * s, 0.022),
        body(1, 1.82 * s, 0.022),
        body(1, 1.88 * s, 0.022),
        body(-1, 1.88 * s, 0.022),
        gold,
      );
      p.quad(a, b, body(1, 1.75 * s, -0.22), body(-1, 1.75 * s, -0.22), 0xb22a16);
    }
    trim.quad(
      body(-1, -0.068, 0.022),
      body(1, -0.068, 0.022),
      body(1, 0.068, 0.022),
      body(-1, 0.068, 0.022),
      0xffcf57,
    );
    p.mesh(part);
    trim.mesh(part, foil);
    return part;
  });
  const spray = group(parent);
  const trail = new Sheet();
  for (const sign of [-1, 1])
    for (let i = 0; i < 17; i++) {
      const u = i / 17,
        x = 1.44 - u * 6,
        z = sign * (0.56 + 0.97 * u + 0.08 * Math.sin(i * 1.7));
      trail.tri(
        [x, 0.11, z],
        [x - 0.56, 0.1, z + sign * 0.16],
        [x - 0.25, 0.097, z + sign * 0.048],
        0xfbe9b4,
      );
    }
  const foam = new T.MeshBasicMaterial({
    color: 0xfaffef,
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
  });
  trail.mesh(spray, foam);
  return (g: Garden) => {
    const t = g.time;
    const { x, z, heading } = g.raft;
    const k = g.barrier,
      loft = Math.sin(k * Math.PI);
    const yaw = heading - Math.PI / 2;
    spray.visible = g.wake > 0.02;
    spray.position.set(x, 0, z);
    spray.rotation.y = yaw;
    foam.opacity = g.wake * 0.72;
    spray.scale.z = 0.98 + 0.052 * Math.sin(5.5 * t);
    sheet.rotation.y = Math.atan2(Math.sin(yaw), Math.cos(yaw)) * (1 - k);
    sheet.position.set(
      mix(x, 0, k),
      mix(0.339 + 0.025 * Math.sin(t * 2.7), 2.27, k) + 3.6 * loft,
      mix(z, spillway, k),
    );
    sheet.rotation.x = (-k * Math.PI) / 2;
    sheet.rotation.z = 0.017 * Math.cos(t * 2.15) * (1 - k);
    sheet.scale.set(mix(0.755, 1, k) - 0.48 * loft, 1, mix(0.51, 1.57, k));
    let px = -pieces * 0.207,
      py = 0.067;
    const centers = [];
    for (let i = 0; i < pieces; i++) {
      const j = i - (pieces - 1) * 0.5;
      const r = range(Math.abs(j), 4.5, 9);
      const a = Math.sign(j) * r * 0.9 * (1 - smooth(k));
      const h = (i % 2 ? 1 : -1) * 0.067;
      const dx = 0.207 * Math.cos(a) - h * Math.sin(a),
        dy = 0.207 * Math.sin(a) + h * Math.cos(a);
      centers.push([px + dx, py + dy]);
      px += 2 * dx;
      py += 2 * dy;
      parts[i].rotation.z = a;
      parts[i].scale.z = 1 - r * 0.68 * (1 - k);
    }
    const cx = (centers[8][0] + centers[9][0]) / 2,
      cy = (centers[8][1] + centers[9][1]) / 2;
    for (const [i, [x, y]] of centers.entries()) parts[i].position.set(x - cx, y - cy, 0);
  };
}
export function makeGarden(parent: T.Group) {
  mountains(parent, false);
  const surface = pond(parent),
    pads = flowers.map((_, i) => lotus(parent, i)),
    edge = beds(parent),
    deck = raft(parent),
    fireflies = motes(parent, 260);
  const fold = landing(parent),
    falls = waterfall(parent);
  return (g: Garden, unfold = 1) => {
    fold(unfold);
    surface(g.time, g.level);
    falls(g.time, g.outflow);
    edge.position.y = g.level;
    for (const place of pads) place(g);
    fireflies(g.time, g.level);
    deck(g);
  };
}
