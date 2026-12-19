import * as T from "three";
import { spillway } from "../simulation/spreads";
import { group, Sheet, foil, TAU, paper, random, type Point } from "./paper";
import { slab, halo, pine, ice, gold, bunting } from "./popups";

const bottom = -5.95;

// The upper pond spills off the fore edge into a lower pool. The red
// accordion arrives between the two brass guides at the head of the fall.
export function waterfall(parent: T.Group) {
  const root = group(parent, 0, 0, spillway);
  const rock = new Sheet(0.32),
    trim = new Sheet(),
    basin = new Sheet(0.49);
  const rng = random(842);
  slab(rock, 0, -0.08, -1.34, 25, 7.53, 3.37, 0x214855);
  slab(rock, 0, -0.07, 0.35, 7, 0.28, 1.12, 0x1a303e);
  slab(trim, 0, -0.25, 0.931, 6.83, 0.07, 0.07, gold);
  for (const s of [-1, 1]) {
    const x = 3.59 * s;
    rock.rod([x, -6.27, 0], [x, 5.51, 0], 0.85, 0.54, pine, 8);
    for (const h of [-4.47, -0.66, 0.3, 4.68, 5.37])
      trim.rod([x, h, 0.01], [x, h + 0.19, 0.01], 0.81 - 0.023 * h, 0.79 - 0.023 * h, gold, 8);
    rock.rod([x, 5.55, 0], [x, 6.71, 0], 1.2, 0.02, 0x1e5257, 8);
    trim.rod([x, 6.28, 0], [x, 6.96, 0], 0.29, 0.032, gold, 8);
    // Stacked facets follow the bank. The lip is open only at the weir.
    for (let i = 0; i < 32; i++) {
      const u = i / 31,
        ax = s * (4.67 + u * 24.66);
      const h = 4.94 + 0.54 * rng() - 1.6 * u;
      const z = 1.1 + rng() * 0.82;
      const layer = (v: number, dx: number, dz: number): Point => [ax + dx * s, v, z + dz];
      const dry = layer(h, 0, -1.52);
      const a = layer(h - 0.65 * rng(), -0.65, -0.67),
        b = layer(h - 0.48 * rng(), 0.65, -0.81);
      const c = layer(1.48 - 0.48 * rng(), -0.79, -0.08),
        d = layer(1.96 * rng(), 0.71, -0.32);
      const e = layer(bottom - 0.41, -0.86, 1.4 * rng()),
        f = layer(bottom - 0.46, 0.82, 1.62 * rng());
      rock
        .tri(dry, a, b, 0x9ca761)
        .tri(dry, [ax - 0.8, h - 0.4, -1.35], a, 0x627f4b)
        .tri(a, b, c, 0x486658)
        .tri(b, c, d, 0x365764)
        .tri(c, d, e, 0x345563)
        .tri(d, e, f, 0x1d3b49)
        .tri(a, c, layer(1, -0.9, -1.66), 0x2d3e42);
      if (i % 3 === 0) trim.tri(a, b, layer(h - 0.49, 0.2, -0.68), 0xc7ab69);
    }
    for (let i = 0; i < 14; i++) {
      const x = s * (4.35 + 6.6 * rng()),
        z = 1.8 + 3.1 * rng(),
        h = 0.31 + rng() * 1.27;
      rock.rod([x, bottom - 0.5, z], [x, bottom + h, z], 1.65, 0.43, 0x3c5960, 5);
      rock.rod([x, bottom + h, z], [x + 0.26, bottom + h + 0.25, z], 0.46, 0.06, 0x899766, 5);
    }
  }
  bunting(root, [-3.59, 5.22, 0.02], [3.59, 5.22, 0.02], 0.6);
  const point = (a: number, r: number): Point => [
    25.7 * r * Math.cos(a),
    bottom,
    1.29 + r * 8.92 * Math.sin(a),
  ];
  for (let i = 0; i < 68; i++) {
    const a = (TAU * i) / 68,
      b = (TAU * (i + 1)) / 68;
    const p = point(a, 1),
      q = point(b, 1);
    basin.tri(point(a, 0), p, q, i % 2 ? 0x2d8394 : 0x469e9d);
    rock.quad(p, q, [q[0], bottom - 0.74, q[2]], [p[0], bottom - 0.74, p[2]], 0x235762);
  }
  for (let i = 0; i < 195; i++) {
    const x = 18 * (rng() - 0.5),
      z = 5 * rng() + 1.1;
    basin.tri(
      [x, bottom + 0.04, z],
      [x + 0.94 * rng(), bottom + 0.046, z],
      [x + 0.06, bottom + 0.04, z + 0.04],
      0xbcf9ef,
    );
  }
  basin.mesh(root);
  rock.mesh(root);
  trim.mesh(root, foil);
  const curtain = group(root),
    water = new Sheet(0.54);
  const colors = [0xbef8ed, 0x3e9db5, 0x58b2ca, 0x80e0e0, 0x408db9, 0xeffff4, 0x75c7cf];
  let prev: Point[] = [];
  for (let i = 0; i <= 52; i++) {
    const x = i / 52 - 0.5,
      p = i % 2 ? 0.103 : -0.07;
    const edge: Point[] = [
      [x * 6.31, 0.102, -1.61],
      [x * 6.45, 0.117, 0.56 + p],
      [x * 6.57, -0.09, 1 + p],
      [x * 6.68, -0.58, 1.35 + p],
      [x * 6.74, -1.48, 1.75 + p],
      [x * 6.88, -3.99, 2.38 + p],
      [x * 7.14, bottom + 0.31, 2.72 + p],
      [x * 7.6, bottom - 0.04, 3.06 + p],
    ];
    if (i)
      for (let j = 1; j < edge.length; j++) {
        const col = j === 1 ? 0x5ed1c8 : j === 2 || j === 7 ? ice : colors[i % colors.length];
        water.quad(prev[j - 1], prev[j], edge[j], edge[j - 1], col, i % 2 ? 0.81 : 1.13);
      }
    prev = edge;
  }
  const wet = paper.clone();
  wet.emissive.set(0x134257);
  wet.roughness = 0.38;
  const falls = water.mesh(curtain, wet);
  falls.castShadow = false;
  const ripples = new Sheet(0.68);
  for (let i = 0; i < 3; i++) halo(ripples, 0, 0.03, 0, 2.1 + i * 0.87, 0.068, 0xc1f8ff, 63, 0.41);
  const foam = ripples.mesh(curtain);
  foam.position.set(0, bottom + 0.08, 3.31);
  foam.scale.z = 0.41;
  const beads = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshStandardMaterial({
      color: 0xf5ffff,
      emissive: 0x41879c,
      flatShading: true,
    }),
    260,
  );
  beads.frustumCulled = false;
  curtain.add(beads);
  const seeds = Array.from({ length: beads.count }, () => [rng() - 0.5, rng(), rng()]);
  const o = new T.Object3D();
  return (t: number, flow: number) => {
    curtain.visible = flow > 0;
    if (!flow) return;
    curtain.scale.x = flow;
    foam.scale.x = 1 + 0.088 * Math.sin(5.4 * t);
    for (const [i, [u, v, w]] of seeds.entries()) {
      const fall = i < 111;
      const a = (v + t * (fall ? 1.19 : 1.46)) % 1;
      const h = Math.sin(a * Math.PI);
      if (fall) {
        o.position.set(u * (6.62 + 0.52 * a), 0.1 + bottom * a * a, 1.19 + a * 1.76);
        o.scale.set(0.035 + 0.036 * w, 0.26 + 0.61 * w, 0.039).multiplyScalar(h);
        o.rotation.set(-Math.atan2(1.76, 11.9 * a), 0.04, 0.04 * u);
      } else {
        o.position.set(u * 7.31, bottom + 0.06 + h * (0.12 + w * 0.84), 2.71 + a * (0.87 + w * 0.62));
        o.rotation.set(a * 4.74, u * 6.12, w * 2.7);
        o.scale.set(0.33, 0.19, 0.53).multiplyScalar((0.35 + w) * h);
      }
      o.updateMatrix();
      beads.setMatrixAt(i, o.matrix);
    }
    beads.instanceMatrix.needsUpdate = true;
  };
}
