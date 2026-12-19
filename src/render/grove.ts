import { Creases, X, type Joint } from "./creases";
import * as T from "three";
import { bank, inland, land, pines, mix, range } from "../simulation/terrain";
import { Sheet, TAU, random, lerp, paper, type Point } from "./paper";

function pine(seed: number) {
  const rng = random(seed);
  const wood = new Sheet(0.39);
  const bark = [0x724022, 0x572f22, 0x5d3925, 0x462315, 0x915c35];
  const greens = [0x26524e, 0x345c54, 0x506e5e, 0x3c6561, 0x224442];
  const leaves = new Sheet(0.47);
  const stem: Point[] = [
    [0, -0.8, 0],
    [0.12, 0.62, 0.03],
    [-0.15, 1.51, -0.14],
    [0.22, 2.38, -0.11],
    [0.35, 3.54, 0.22],
    [0.1, 4.52, 0.11],
    [0, 5.75, -0.13],
  ];
  const rig = new Creases();
  const base = rig.hinge([0, 0, 0], X, -1.49, 0, 0.49);
  const top = rig.hinge(stem[3], X, 2.92, 0.1, 0.66, base);
  for (let i = 1; i < stem.length; i++) {
    wood.rod(stem[i - 1], stem[i], (7 - i) * 0.059, (6 - i) * 0.057 + 0.025, bark[i % 5], 7, 0.67);
    rig.mark(i <= 3 ? base : top, wood);
  }
  for (let i = 0; i < 7; i++) {
    const a = (TAU * i) / 7;
    const foot: Point = [Math.cos(a) * 0.52, 0.073, Math.sin(a) * 0.52];
    wood
      .rod(stem[1], foot, 0.19, 0.147, bark[(i + 2) % 5], 4)
      .rod(foot, [foot[0] * 2, -0.12, foot[2] * 2], 0.146, 0.01, bark[(i + 3) % 5], 4);
  }
  rig.mark(base, wood);
  // Bonsai boughs terminate in pleated fans with folded-under rims.
  function fan(p: Point, r: number, lean: number, turn: number, limb: Joint) {
    const axis: Point = [Math.cos(turn), 0, Math.sin(turn)];
    const left = rig.hinge(p, axis, -1.34, 0.4, 0.92, limb),
      right = rig.hinge(p, axis, 1.34, 0.46, 1, limb);
    const tint = greens[Math.floor(rng() * greens.length)];
    const tip: Point = [p[0], p[1] + r * 0.69, p[2]];
    const count = 36;
    const outline = (j: number): Point => {
      const a = (TAU * j) / count + turn;
      const l = r * (j % 2 ? 0.92 : 1) * (0.94 + 0.088 * Math.sin(a * 3 + lean));
      return [
        p[0] + Math.cos(a) * l,
        p[1] + r * (Math.sin(a) * lean + Math.sin(a * 2.7) * 0.043 + (j % 2 ? -0.065 : 0.072)),
        p[2] + Math.sin(a) * l * 0.91,
      ];
    };
    const under: Point = [p[0], p[1] - 0.055 * r, p[2]];
    for (let i = 0; i < count; i++) {
      const a = outline(i),
        b = outline((i + 1) % count);
      const c = lerp(a, under, 0.083),
        d = lerp(b, under, 0.083);
      c[1] -= 0.078 * r;
      d[1] -= 0.078 * r;
      leaves
        .tri(tip, a, b, tint, i % 2 ? 0.83 : 1.04)
        .quad(a, b, d, c, 0x74836b, 0.79)
        .tri(under, c, d, 0x34493d, 0.73);
      if (!(i % 2)) {
        const rim = lerp(a, b, 0.055);
        leaves.tri(tip, [a[0], a[1] + 0.006, a[2]], rim, 0x97a773, 0.87);
      }
      if (i === count / 2 - 1) rig.mark(left, leaves);
    }
    rig.mark(right, leaves);
  }
  for (let i = 0; i < 10; i++) {
    const a = i * 2.4 + rng() * 0.56;
    const r = (1 - 0.043 * i) * (1.32 + rng() * 0.58);
    const start = stem[2 + Math.floor(i * 0.337)];
    const tip: Point = [Math.cos(a) * r, 2.31 + i * 0.304, Math.sin(a) * r];
    const elbow = lerp(start, tip, 0.69);
    elbow[1] -= 0.34;
    wood
      .rod(start, elbow, 0.128, 0.077, bark[i % 5], 5, 0.54)
      .rod(elbow, tip, 0.084, 0.013, bark[(i + 1) % 5], 4, 0.52);
    const arm = rig.hinge(
      start,
      [-Math.sin(a), 0, Math.cos(a)],
      0.98 - 0.042 * i,
      0.22 + 0.019 * i,
      0.71 + 0.018 * i,
      start === stem[2] ? base : top,
    );
    rig.mark(arm, wood);
    fan(tip, (0.91 + 0.43 * rng()) * (1 - 0.02 * i), rng() * 0.32 - 0.16, a, arm);
  }
  fan(stem[6], 1.29, 0.17, 1.4, top);
  const shapes = [wood.geometry(), leaves.geometry()];
  rig.bind(wood, shapes[0]);
  rig.bind(leaves, shapes[1]);
  return { shapes, rig };
}

function bunch(seed: number, flower: boolean) {
  const rng = random(seed);
  const detail = new Sheet(1.16);
  const straw = [0xffca52, 0xc17b18, 0xed9d27, 0xd18a33, 0xe6b55e];
  const greens = [0x456145, 0x8c954a, 0x52673c, 0x617c51];
  function blade(a: number, h: number, w: number, r: number, color: number) {
    const point = (k: number, t: number, y: number): Point => [
      r * k * Math.cos(a) - w * t * Math.sin(a),
      y * h - 0.035,
      r * k * Math.sin(a) + w * t * Math.cos(a),
    ];
    const a0 = point(0.03, -0.52, 0),
      b0 = point(0.03, 0.52, 0),
      m = point(0.31, 0, 0.68);
    const v = point(0.38, 1, 0.61),
      u = point(0.38, -1, 0.61);
    const tip = point(1, 0.17, 1);
    detail
      .quad(a0, b0, v, u, color, 0.56)
      .tri(a0, u, m, color, 0.74)
      .tri(m, v, b0, color, 0.87)
      .tri(u, m, tip, color)
      .tri(tip, m, v, color, 0.81);
  }
  for (let i = 0; i < (flower ? 9 : 13); i++) {
    const palette = flower ? greens : straw;
    blade(
      i * 2.4,
      rng() * (flower ? 0.16 : 0.5) + 0.1,
      flower ? 0.09 : 0.042,
      0.15 + rng() * 0.29,
      palette[Math.floor(rng() * palette.length)],
    );
  }
  if (flower)
    for (let j = 0; j < 3; j++) {
      const x = 0.18 * Math.sin(j * 2.2),
        z = 0.18 * Math.cos(j * 2.2),
        h = 0.22 + rng() * 0.2;
      detail.rod([0, 0, 0], [x, h, z], 0.016, 0.008, 0x7f954d, 4);
      const angle = rng() * TAU;
      const scale = 0.69 + rng() * 0.55;
      const local = (u: number, v: number, t: number): Point => [
        x + scale * (u * Math.cos(angle) + v * 0.56 * Math.sin(angle)),
        h + scale * (v * 0.78 + t),
        z + scale * (v * 0.56 * Math.cos(angle) - u * Math.sin(angle)),
      ];
      const p = local(0, 0, 0);
      for (let i = 0; i < 5; i++) {
        const a = (TAU * i) / 5;
        const ray = (r: number, w: number, t: number) =>
          local(r * Math.cos(a) + w * Math.sin(a), r * Math.sin(a) - w * Math.cos(a), t);
        const tip = ray(0.143, 0, 0.065);
        const m = ray(0.072, 0, 0.012);
        for (const d of [-1, 1]) {
          const b = ray(0.068, d * 0.045, 0.052);
          const c = ray(0.116, d * 0.04, 0.07);
          detail.tri(p, b, m, 0xffe7be).tri(m, b, c, 0xfffaf2, 1.42).tri(m, c, tip, 0xffffff, 1.53);
        }
        detail.rod(p, ray(0.033, 0, 0.067), 0.012, 0.013, 0xffaa11, 3);
      }
    }
  return detail.geometry();
}

type Plant = [number, number, number, number];
function scatter(parent: T.Group, geometry: T.BufferGeometry, points: Plant[], shadow: boolean) {
  const mesh = new T.InstancedMesh(geometry, paper, points.length);
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  const dummy = new T.Object3D();
  for (const [i, [x, z, k, angle]] of points.entries()) {
    dummy.position.set(x, land(x, z), z);
    dummy.rotation.y = angle;
    dummy.scale.setScalar(k);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  }
  parent.add(mesh);
  return mesh;
}
export function grove(world: T.Group) {
  const rng = random(203);
  const trees = pines.map(([x, z, h]): Plant => [x, z, h / 6.4, rng() * TAU]);
  // Group similar specimens into a few instanced draws.
  const batches = Array.from({ length: 3 }, (_, n) => {
    const pts = trees.filter((_, i) => i % 3 === n);
    const { shapes, rig } = pine(51 + n);
    const parts = shapes.map((g) => scatter(world, g, pts, true));
    const transforms = pts.map((_, i) => {
      const m = new T.Matrix4();
      parts[0].getMatrixAt(i, m);
      return m;
    });
    return { pts, parts, transforms, rig, delay: n * 0.075 };
  });
  const grass: Plant[] = [],
    flowers: Plant[] = [];
  for (const s of [-1, 1]) {
    for (let i = 0; i < 105; i++) {
      const z = rng() * 58 - 29;
      const x = bank(s, z) + s * (i < 50 ? 0.22 + rng() * 0.86 : 2 + rng() * 11);
      if (Math.abs(x) < 7 && Math.abs(z) < 3.74) continue;
      for (let j = 0; j < 4; j++) {
        const a = x + (rng() - 0.5) * 1.34,
          b = z + (rng() - 0.5) * 1.46;
        if (inland(a, b) < 0.086) continue;
        grass.push([a, b, 0.45 + rng() * 0.82, rng() * TAU]);
        if (j === 0 || rng() < 0.22) flowers.push([a, b, 0.67 + rng() * 0.79, rng() * TAU]);
      }
    }
    for (const [a, b, k] of [
      [3.46, -1.62, 1.11],
      [3.91, -1.62, 0.8],
      [5.3, -1.45, 0.99],
      [5.55, 2.42, 1.1],
      [6.68, 1.26, 0.94],
      [7.38, 0.88, 1.21],
      [3.55, 2.38, 0.81],
      [3.88, 2.75, 0.65],
    ]) {
      flowers.push([a * s, b, k, rng() * TAU]);
      grass.push([(a + 0.23) * s, b - 0.18, k * 1.17, rng() * TAU]);
    }
  }
  for (const [j, plants] of [grass, flowers].entries())
    for (let i = 0; i < 3; i++)
      scatter(
        world,
        bunch(30 + i, j === 1),
        plants.filter((_, k) => k % 3 === i),
        true,
      );
  const a = new T.Vector3(),
    b = new T.Vector3(),
    q = new T.Vector3(),
    matrix = new T.Matrix4();
  return (camera: T.Vector3, hero: T.Vector3, unfold = 1) => {
    // Move obscuring boughs out of the way along the sight line to the player.
    a.copy(camera).sub(hero);
    for (const { parts, transforms, pts, rig, delay } of batches) {
      rig.pose(range(unfold, delay, 0.82 + delay));
      for (const [i, [x, z, k]] of pts.entries()) {
        b.set(x, land(x, z) + 3 * k, z).sub(hero);
        const f = T.MathUtils.clamp(a.dot(b) / a.lengthSq(), 0, 1);
        q.copy(a).multiplyScalar(f).sub(b);
        const dist = Math.sqrt(q.x * q.x + q.z * q.z + 0.39 * q.y * q.y);
        const scale = mix(1, range(dist, 1.33 * k, 3.2 * k + 0.4), range(f, 0.04, 0.3));
        matrix.copy(transforms[i]).scale(q.setScalar(Math.max(scale, 0.0001)));
        for (const m of parts) m.setMatrixAt(i, matrix);
      }
      for (const m of parts) m.instanceMatrix.needsUpdate = true;
    }
  };
}
