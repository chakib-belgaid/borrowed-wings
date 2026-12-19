import { Creases, X, type Joint } from "./creases";
import * as T from "three";
import {
  foil,
  group,
  type Point,
  Sheet,
  stroke,
  mount,
  paper,
  lerp,
  random,
  vec,
  xyz,
  GOLD,
} from "./paper";
import { range } from "../simulation/valley";

// Every point is a lobe of a single pleated fan. The valleys meet at the
// petiole, shared by the tree leaves, the wing spars and the gold outlines.
const leafTips: Point[] = [
  [-0.57, -0.085, -0.04],
  [-0.82, 0.33, 0.054],
  [-0.56, 0.815, -0.014],
  [0, 1.18, 0.032],
  [0.554, 0.838, -0.072],
  [0.83, 0.355, 0.029],
  [0.64, -0.082, -0.064],
];
const wingTips: Point[] = [
  [0.99, 1.75, -0.21],
  [2.77, 2.09, -0.11],
  [4.13, 1.66, 0.04],
  [5.32, 1.13, 0.22],
  [4.45, 0.55, 0.56],
  [3.29, -0.084, 0.52],
  [1.68, -0.46, 0.275],
];
const up = (p: Point, d: number): Point => [p[0], p[1], p[2] + d];
const origin: Point = [0, 0, 0];
const palette = [0xef4b20, 0xce2411, 0xe73813, 0xff5221, 0xd72c11, 0xf14b18, 0xbf210a];

function valleys(tips: Point[]) {
  const wing = tips === wingTips;
  const ends: Point[] = [wing ? [0.06, 0.44, -0.15] : [-0.19, -0.107, -0.02]];
  for (let i = 1; i < tips.length; i++) {
    const k = wing ? [0.69, 0.79, 0.81, 0.8, 0.77, 0.71] : [0.64, 0.66, 0.63, 0.63, 0.66, 0.64];
    const v = lerp(origin, lerp(tips[i - 1], tips[i], 0.5), k[i - 1]);
    ends.push(up(v, wing ? -0.06 : -0.023));
  }
  ends.push(wing ? [0.5, -0.33, 0.1] : [0.19, -0.107, -0.02]);
  return ends;
}

function lobe(
  s: Sheet,
  g: Sheet,
  tip: Point,
  lo: Point,
  hi: Point,
  i: number,
  wing: boolean,
  color?: number,
) {
  const tint = color ?? palette[i];
  const height = wing ? 0.196 : 0.06;
  const ridge = up(lerp(origin, tip, 0.6), height);
  const foot = up(origin, height * 0.19);
  const offset = wing ? 0.014 : 0.004;
  for (const [j, side] of [lo, hi].entries()) {
    const center = lerp(tip, side, 0.63);
    const v = vec(side).sub(vec(tip));
    const perp = new T.Vector3(-v.y, v.x, 0).multiplyScalar(j ? 1 : -1);
    const tooth = (t: number, d: number, z: number) =>
      xyz(
        vec(lerp(side, tip, t))
          .addScaledVector(perp, d)
          .add(new T.Vector3(0, 0, z * height)),
      );
    const points = [
      side,
      tooth(0.13, 0.092, 0.032),
      tooth(0.22, 0.031, 0.087),
      tooth(0.49, 0.128, 0.26),
      tooth(0.48, 0.032, -0.04),
      tooth(0.71, 0.056, 0.11),
      tooth(0.7, 0.012, 0.14),
      tip,
    ];
    const middle = up(lerp(center, ridge, 0.53), -0.49 * height);
    const shade = (i + j) % 2 === 0 ? 0.89 : 1.04;
    s.tri(foot, side, middle, tint, shade * 0.9).tri(foot, ridge, middle, tint, shade);
    s.tri(middle, ridge, tip, tint, shade * 0.96);
    for (let n = 1; n < points.length; n++)
      s.tri(middle, points[n - 1], points[n], tint, shade * (n % 2 ? 0.91 : 1.1));
    if (wing) {
      stroke(g, up(lerp(foot, ridge, 0.42), offset), up(middle, offset), 0.012, 0xffab35);
      stroke(g, up(middle, offset), up(points[3], offset), 0.008, 0xffae33);
      stroke(g, up(lerp(ridge, tip, 0.09), offset), up(points[5], offset), 0.009, 0xffbd4e);
      stroke(
        g,
        up(lerp(foot, ridge, 0.19), offset),
        up(lerp(middle, side, 0.79), offset),
        0.009,
        0xed9b33,
      );
    }
  }
  if (wing) {
    // Foil printed on both sides of the glider.
    stroke(g, up(foot, -offset), up(ridge, -offset), 0.028, GOLD, 0.63);
    stroke(g, up(ridge, -offset), up(tip, -offset), 0.015, 0xffd477);
  }
  stroke(g, up(foot, offset), up(ridge, offset), wing ? 0.031 : 0.007, GOLD, 0.54);
  stroke(g, up(ridge, offset), up(tip, offset), wing ? 0.015 : 0.004, 0xffd477);
}
export function leafModel(color?: number, rig?: Creases) {
  const s = new Sheet(1.48),
    g = new Sheet(),
    joints = valleys(leafTips);
  const pleats: Joint[] = [];
  if (rig) {
    pleats[3] = rig.hinge(origin, X, -0.9, 0.26, 0.84);
    for (const dir of [-1, 1])
      for (let d = 1; d < 4; d++) {
        const i = 3 + dir * d;
        pleats[i] = rig.hinge(
          origin,
          joints[dir > 0 ? i : i + 1],
          dir * (d % 2 ? 2.45 : -2.45),
          0.37 + 0.074 * d,
          0.84 + 0.05 * d,
          pleats[i - dir],
        );
      }
  }
  for (const [i, p] of leafTips.entries()) {
    lobe(s, g, p, joints[i], joints[i + 1], i, false, color);
    if (rig) rig.mark(pleats[i], s, g);
  }
  s.rod([0, -0.34, 0.014], origin, 0.014, 0.025, 0x842b11, 4);
  const shape = [s.geometry(), g.geometry()] as const;
  if (rig) {
    rig.bind(s, shape[0]);
    rig.bind(g, shape[1]);
  }
  return shape;
}
export function leaf(parent: T.Object3D, model: ReturnType<typeof leafModel>) {
  const o = group(parent);
  mount(o, model[0]);
  mount(o, model[1], foil);
  return o;
}
export function sigil(parent: T.Object3D) {
  const o = group(parent);
  const segments = new Sheet(),
    joint = valleys(leafTips);
  for (const [i, pt] of leafTips.entries()) {
    stroke(segments, joint[i], pt, 0.019, GOLD, 0.64);
    stroke(segments, pt, joint[i + 1], 0.012, GOLD, 0.8);
    stroke(segments, origin, lerp(origin, pt, 0.66), 0.009, 0xffcc48, 0.28);
  }
  stroke(segments, [0, -0.36, 0], origin, 0.018, GOLD, 0.67);
  const mat = foil.clone();
  mat.transparent = true;
  mat.depthWrite = false;
  segments.mesh(o, mat);
  o.rotation.x = -1.42;
  o.scale.set(1.18, 1.44, 1);
  return { o, mat };
}

function canopy(scene: T.Group, rig: Creases) {
  const branch = new Sheet();
  const trunk: Point[] = [
    [0, -0.02, 0],
    [-0.08, 0.42, 0],
    [0.12, 1.32, -0.035],
    [-0.15, 2.06, 0],
    [0.13, 3.04, -0.2],
    [0.44, 4.0, -0.08],
    [0.39, 4.825, -0.023],
  ];
  const foot = rig.hinge(origin, X, -1.48, 0, 0.49);
  const upper = rig.hinge(trunk[3], X, 2.88, 0.17, 0.65, foot);
  const sizes = [0.46, 0.315, 0.243, 0.218, 0.14, 0.088, 0.023];
  const rng = random();
  const bark = [0x874329, 0x6a3622, 0xa85228, 0x602c1a];
  for (let i = 0; i < trunk.length - 1; i++) {
    branch.rod(trunk[i], trunk[i + 1], sizes[i], sizes[i + 1], bark[i % 4], 7, 0.67 * (i % 2 ? 1 : -1));
    for (let j = 0; j < 4; j++) {
      const a = j * 1.57 + i * 0.4;
      const edge = (n: number, u: number): Point => [
        trunk[n][0] + Math.cos(a + u) * sizes[n],
        trunk[n][1],
        trunk[n][2] + Math.sin(a + u) * sizes[n],
      ];
      branch.tri(edge(i, 0), edge(i, 0.63), edge(i + 1, 0.63), bark[j]);
    }
    rig.mark(i < 3 ? foot : upper, branch);
  }
  for (let i = 0; i < 9; i++) {
    const a = i * 2.39;
    const near: Point = [0.46 * Math.cos(a), 0.106, 0.41 * Math.sin(a)];
    const end: Point = [(1.04 + rng() * 0.42) * Math.cos(a), 0.019, 0.78 * Math.sin(a)];
    branch
      .rod([0, 0.52, -0.046], near, 0.164, 0.14, bark[i % 4], 4)
      .rod(near, end, 0.14, 0.008, bark[i % 4], 4);
  }
  rig.mark(foot, branch);
  const branches: Point[] = [
    [-1.76, 3.16, 0],
    [-2.42, 3.64, -0.35],
    [-1.42, 4.43, 0.04],
    [-0.83, 5.05, 0.14],
    [0.3, 5.39, -0.4],
    [1.01, 4.66, 0.35],
    [2.31, 4.02, -0.48],
    [2.78, 3.37, 0.1],
    [1.58, 3.04, 0.3],
    [0.03, 3.76, 0.71],
    [-0.6, 3.22, 0.47],
    [0.71, 3.6, -0.4],
    [2.95, 4.52, 0.045],
    [1.69, 5.12, 0.12],
  ];
  const clusters: { point: Point; joint: Joint }[] = [];
  for (const [i, tip] of branches.entries()) {
    const base = trunk[tip[1] > 4.55 ? 4 : tip[1] > 3.6 ? 3 : 2];
    const dir = tip[0] > 0 ? 1 : -1;
    const joint = rig.hinge(
      base,
      [base[2] - tip[2], 0, tip[0] - base[0]],
      Math.atan2(Math.hypot(tip[0] - base[0], tip[2] - base[2]), tip[1] - base[1]),
      0.32 + i * 0.009,
      0.73 + i * 0.01,
      base === trunk[2] ? foot : upper,
    );
    const mid = lerp(base, tip, 0.44);
    mid[1] += 0.31;
    mid[0] -= 0.12 * dir;
    const fork = lerp(mid, tip, 0.63);
    fork[1] -= 0.12;
    branch
      .rod(base, mid, 0.137, 0.09, bark[i % 4], 5)
      .rod(mid, fork, 0.093, 0.052, bark[(i + 2) % 4], 5)
      .rod(fork, tip, 0.054, 0.009, 0x732f18, 4);
    for (let j = 0; j < 4; j++) {
      const start = lerp(fork, tip, rng());
      const last: Point = [
        start[0] + (rng() - 0.48) * 0.82,
        start[1] + rng() * 0.7 - 0.21,
        start[2] + (rng() - 0.5) * 0.81,
      ];
      branch.rod(start, last, 0.036, 0.006, bark[j], 4);
      clusters.push({ point: last, joint });
    }
    rig.mark(joint, branch);
    clusters.push({ point: tip, joint });
  }
  rig.bind(branch, branch.mesh(scene).geometry);
  return clusters;
}
export function wing(parent: T.Group, side: number) {
  const o = group(parent);
  o.scale.x = side;
  const joint = valleys(wingTips);
  const panels = wingTips.map((tip, i) => {
    const part = group(o);
    const s = new Sheet(0.83),
      lines = new Sheet();
    lobe(s, lines, tip, joint[i], joint[i + 1], i, true);
    s.mesh(part);
    lines.mesh(part, foil);
    return part;
  });
  const frame = new Sheet();
  frame.rod([-0.31, 0.01, 0], [0.08, 0.04, 0.03], 0.081, 0.099, 0x972d0c, 5);
  frame.rod([0, 0, 0.03], [0.99, 0.285, 0.02], 0.072, 0.022, 0x8c370f);
  frame.rod([0.65, 0.21, 0.015], [1.84, 0.56, -0.02], 0.042, 0.016, 0x842f18);
  frame.mesh(o);

  const pin = new T.Vector3(0, 0, 0.196 * 0.19);
  const axes = joint.map((p) => vec(p).sub(pin).normalize());
  // Hinge each neighbouring leaf lobe on its shared valley. Both sides
  // of a crease meet even as the leading edge twists into the upstroke.
  const bend = new T.Quaternion();
  function flex(phase: number, weight: number) {
    for (const dir of [-1, 1]) {
      for (let d = 1; d <= 3; d++) {
        const i = 3 + dir * d;
        const axis = axes[dir > 0 ? i : i + 1];
        const angle = (Math.cos(phase - 0.27 * d) * 0.128 + dir * 0.062) * weight;
        const panel = panels[i];
        panel.quaternion.copy(panels[i - dir].quaternion).multiply(bend.setFromAxisAngle(axis, angle));
        panel.position.copy(pin).applyQuaternion(panel.quaternion).negate().add(pin);
      }
    }
  }
  return {
    spar: (inner: boolean) =>
      o.localToWorld(new T.Vector3(inner ? 0.038 : 1.26, inner ? 0.015 : 0.361, inner ? 0.03 : 0.054)),
    tip: () => panels[3].localToWorld(vec(wingTips[3])),
    pose(spread: number, phase: number, effort = 0) {
      o.visible = spread > 0;
      const weight =
        range(spread, 0.66, 1) * (1 + 0.18 * Math.max(0, effort) + 0.58 * Math.min(0, effort));
      // A quick power stroke and a slower recovery, mirrored about the spine.
      const sweep = Math.sin(phase - 0.18 * Math.sin(phase));
      o.rotation.set(
        0.58 + weight * 0.16 * Math.cos(phase - 0.34),
        side * (-0.064 + 0.073 * weight * Math.cos(phase)),
        side * (0.08 + 0.435 * weight * sweep),
      );
      for (const [i, item] of panels.entries()) {
        const f = range(spread, 0.044 * Math.abs(i - 3), 1);
        item.rotation.set((1 - f) * (i % 2 ? 1 : -1) * 1.23, (1 - f) * 1.16, (i - 3) * 0.338 * (1 - f));
        item.scale.set(0.76 + 0.24 * f, 0.81 + 0.19 * f, 0.48 + 0.52 * f);
        item.position.set(0, 0, 0);
      }
      if (spread === 1) flex(phase, weight);
      o.scale.set(side * spread, spread, spread);
      o.position.x = side * spread * 0.29;
    },
  };
}
export function maple(scene: T.Object3D) {
  const timber = group(scene);
  const rig = new Creases();
  const clusters = canopy(timber, rig);
  const wingRoot = group(scene);
  const wings = [wing(wingRoot, 1), wing(wingRoot, -1)];
  const model = leafModel(undefined, rig);
  const rng = random(12);
  const leaves = clusters.flatMap(({ point: [x, y, z], joint }) =>
    Array.from({ length: 3 }, () => ({
      joint,
      x: x + (rng() - 0.5) * 0.56,
      y: y + (rng() - 0.5) * 0.44,
      z: z + (rng() - 0.5) * 0.77,
      rot: (rng() - 0.5) * 4.41,
      tilt: rng() * 0.99 - 0.49,
      yaw: rng() * 0.96 - 0.48,
      size: 0.36 + rng() * 0.375,
      dye: rng(),
      delay: rng() * 0.21,
    })),
  );
  const crown = new T.InstancedMesh(model[0], paper, leaves.length);
  const veins = new T.InstancedMesh(model[1], foil, leaves.length);
  for (const m of [crown, veins]) {
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    m.frustumCulled = false;
    m.receiveShadow = true;
    scene.add(m);
  }
  crown.castShadow = true;
  const dummy = new T.Object3D(),
    branchPoint = new T.Vector3();
  for (let n = 0; n < leaves.length; n++)
    crown.setColorAt(
      n,
      new T.Color().setRGB(1.37 - leaves[n].dye * 0.46, 0.54 + leaves[n].dye * 0.81, 0.51),
    );
  return {
    spar: (side: number, inner: boolean) => wings[side > 0 ? 0 : 1].spar(inner),
    leaves,
    pose(
      time: number,
      anchor: number,
      k: number,
      pilot: Point,
      bank: number,
      az: number,
      ay: number,
      heading: number,
      span = 0,
      unfold = 1,
      beat = 0,
      effort = 0,
    ) {
      rig.pose(unfold);
      const f = k;
      const root = new T.Vector3(...pilot);
      root.y += 2.38;
      root.x -= 0.09 * f;
      root.z += 0.04;
      const sign = anchor < 0 ? 1 : -1;
      const foot = new T.Vector3(anchor, ay, az);
      const knot = foot
        .clone()
        .add(new T.Vector3(0, 3.4, 0))
        .lerp(root, range(f, 0.19, 0.92));
      const close = Math.max(range(f, 0.045, 0.635), range(span, 0, 0.65));
      timber.position.copy(foot).lerp(knot, span ? 0 : 1 - (1 - close) ** 1.39);
      timber.rotation.z = span ? 1.47 * close : -sign * Math.sin(close * Math.PI) * 0.089;
      timber.scale.set(sign * (1 - close ** 2), (1 - close) ** 1.39, 1 - close);
      timber.visible = close < 1;
      wingRoot.position.copy(knot);
      wingRoot.rotation.z = bank;
      wingRoot.scale.setScalar(0.97);
      wingRoot.rotation.y = -sign * (1 - f) * 0.33 + f * heading;
      for (const item of wings) item.pose(range(f, 0.18, 1), beat, effort);
      crown.visible = veins.visible = f < 0.94 && span < 0.92;
      if (!crown.visible) return;
      for (const [i, it] of leaves.entries()) {
        const l = range(f, it.delay, 0.73 + it.delay);
        const flicker = Math.sin(it.x * 2.03 + time * 1.29 + it.y);
        branchPoint.set(it.x, it.y, it.z * 1.55).applyMatrix4(it.joint.matrix);
        const dx = branchPoint.x * sign;
        dummy.position
          .set(anchor + dx, branchPoint.y + ay + flicker * 0.026, branchPoint.z + az)
          .lerp(knot, l);
        dummy.position.x += Math.sin(l * Math.PI) * dx * 0.19 + Math.sign(dx) * l * l * it.size * 2.23;
        dummy.position.y += Math.sin(l * Math.PI) * 0.56 + l * l * it.dye * 0.56;
        const pleat = range(span, it.delay * 0.55, 0.64 + it.delay);
        if (pleat > 0) {
          dummy.position.lerp(
            new T.Vector3(anchor - 6.41 * (it.y / 6.4), 0.16, az + 0.64 + 0.28 * it.x),
            pleat,
          );
        }
        dummy.rotation.set(
          it.tilt + flicker * 0.09 + l * 2.6 * it.dye,
          it.yaw + l * 3.42 * it.dye,
          it.rot + flicker * 0.072 + l * 3.2,
        );
        dummy.scale.set(it.size * (1 - l ** 3), it.size * (1 - l ** 3), it.size * (1 - l ** 3));
        dummy.scale.multiplyScalar(1 - pleat ** 3);
        dummy.updateMatrix();
        crown.setMatrixAt(i, dummy.matrix);
        veins.setMatrixAt(i, dummy.matrix);
      }
      crown.instanceMatrix.needsUpdate = veins.instanceMatrix.needsUpdate = true;
    },
  };
}
export function foldLeaf(parent: T.Group) {
  const leaf = group(parent);
  const sides = [-1, 1].map((s) => {
    const panel = group(leaf);
    const a = new Sheet(),
      b = new Sheet(),
      joint = valleys(leafTips);
    for (let i = 0; i < 3; i++) lobe(a, b, leafTips[i], joint[i], joint[i + 1], i, false, 0xfe710e);
    a.tri([0, 0, 0.01], joint[3], leafTips[3], 0xff9b1d);
    stroke(b, [0, -0.21, 0.025], leafTips[3], 0.019);
    a.mesh(panel);
    b.mesh(panel, foil);
    panel.scale.x = s;
    return panel;
  });
  return {
    leaf,
    pose(k: number) {
      for (const [i, part] of sides.entries()) part.rotation.y = (i ? 1 : -1) * range(k, 0, 0.68) * 1.62;
      const a = 1 - range(k, 0.36, 0.78);
      leaf.scale.setScalar(a * 0.87);
      leaf.visible = a > 0;
      leaf.rotation.x = -0.84 * (1 - range(k, 0, 0.5));
      leaf.rotation.z = -0.66 + 0.86 * range(k, 0, 0.49);
    },
  };
}
