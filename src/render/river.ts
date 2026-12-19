import * as T from "three";
import { mix, range, SPAN, LANE, type Valley } from "../simulation/valley";
import { leafModel } from "./maple";
import { foil, group, paper, type Point, random, Sheet, stream, stroke, TAU } from "./paper";
import { arch, WATER, bank } from "../simulation/terrain";

// A connected strip of 32 pleats. The gold ridge leaves the water in
// order from the roots to the far tip. The animal only walks on a full span.
export function river(
  scene: T.Group,
  foliage: Array<{ x: number; y: number; rot: number; size: number }>,
) {
  const skin = paper.clone();
  skin.transparent = true;
  skin.color.set(0xe63a12);
  const gold = foil.clone();
  gold.transparent = true;
  const root = group(scene);
  const imageMat = new T.MeshBasicMaterial({
    transparent: true,
    side: T.DoubleSide,
    color: 0x984548,
    depthWrite: false,
    vertexColors: true,
  });
  const image = new T.InstancedMesh(leafModel()[0], imageMat, foliage.length);
  image.frustumCulled = false;
  image.renderOrder = -2;
  root.add(image);
  const under = paper.clone();
  under.color.set(0x7f2213);
  under.transparent = true;
  const lip = stream(root, under, 33);
  const strip = stream(root, skin, 33),
    vein = stream(root, gold, 33);
  const plates = Array.from({ length: 16 }, (_, i) => {
    const part = group(root);
    const p = new Sheet(),
      g = new Sheet();
    for (const s of [-1, 1]) {
      const a: Point = [0.055, 0, 0],
        b: Point = [-0.415, 0, 0],
        mid: Point = [-0.32, -0.095, s * 0.55];
      const tip: Point = [-0.65, -0.045, s * 1.03],
        rear: Point = [-0.054, -0.18, s * 0.74];
      const edge: Point = [-0.32, -0.095, s * 0.83],
        corner: Point = [-0.44, -0.11, s * 0.63];
      p.tri(a, b, mid, 0xff5322)
        .tri(a, mid, rear, 0xff3914)
        .tri(rear, mid, edge, 0xc73116)
        .tri(edge, mid, tip, 0xe64212)
        .tri(tip, mid, corner, 0xff4915)
        .tri(corner, mid, b, 0xc52c0b)
        .tri(corner, b, [-0.56, -0.1, s * 0.45], 0xd8240a);
      stroke(g, [0, 0.018, 0], [-0.32, -0.058, s * 0.55], 0.012, 0xfcb136);
      g.tri([-0.3, -0.069, s * 0.565], [-0.343, -0.069, s * 0.55], tip, 0xffbd5e);
    }
    const red = paper.clone();
    red.transparent = true;
    p.mesh(part, red);
    g.mesh(part, gold);
    return { part, red, i };
  });
  const spark = group(scene);
  const rand = random();
  const scratch = new Sheet();
  scratch.tri([-0.31, 0.005, 0], [0.01, -0.013, 0], [0.27, 0, 0], 0xffedb5);
  const shine = new T.MeshBasicMaterial({
    color: 0xfff1cc,
    transparent: true,
    opacity: 0.66,
    side: T.DoubleSide,
    depthWrite: false,
  });
  const glints = new T.InstancedMesh(scratch.geometry(), shine, 610);
  glints.frustumCulled = false;
  spark.add(glints);
  const markers = Array.from({ length: glints.count }, () => [rand(), rand(), rand(), rand()]);
  const d = new T.Object3D();
  return (g: Valley, t: number) => {
    for (let i = 0; i < markers.length; i++) {
      const [x, y, z, s] = markers[i];
      const u = (y + t * (0.054 + 0.014 * s)) % 1;
      const v = u * 64 - 32;
      d.position.set(
        mix(bank(-1, v), bank(1, v), x) + 0.065 * Math.sin(t + x * 12),
        WATER + 0.104 + 0.047 * Math.sin(5.11 * v - 0.54 * x - t),
        v,
      );
      d.rotation.z = -0.024 + Math.cos(s * 14 + t * 0.66) * 0.083;
      d.rotation.y = Math.sin(s * 5 + t * 0.3) * 0.51;
      d.scale.setScalar(
        Math.sin(Math.PI * u) * (0.4 + 0.56 * z) * (0.56 + 0.52 * Math.sin(t * 2.7 + z * 62)) ** 3,
      );
      d.updateMatrix();
      glints.setMatrixAt(i, d.matrix);
    }
    glints.instanceMatrix.needsUpdate = true;
    root.position.z = g.anchorZ;
    const reveal =
      g.stage === "root" && !g.west
        ? range(g.fold, 0.65, 1)
        : ["water", "home"].includes(g.stage)
          ? 1
          : 0;
    root.visible =
      reveal > 0 &&
      !g.west &&
      Math.abs(g.anchorZ) < 1.86 &&
      (g.walk > 0 || g.stage !== "home" || g.aligned);
    if (!root.visible) return;
    const lift = (u: number) => range(g.bridge, 0.42 * u, 0.58 + 0.42 * u);
    const pos = (u: number): Point => {
      const k = lift(u);
      const wave = Math.sin(t * 2.95 - u * 32) * 0.055;
      const end = range(u, 0, g.aligned ? 0.126 : 0.545);
      return [
        g.anchor - u * SPAN,
        mix(mix(0.032, WATER + 0.171 + wave, end), arch(u) + 0.066, k),
        mix(LANE + end * 0.36, LANE, k),
      ];
    };
    image.visible = g.bridge < 0.95;
    if (image.visible) {
      imageMat.opacity = reveal * 0.24 * (1 - range(g.bridge, 0.22, 0.91));
      for (const [i, l] of foliage.entries()) {
        const u = (l.y / 6.13) * 0.94,
          k = lift(u);
        const [x, y, z] = pos(u);
        const sz = (1 - k) * l.size;
        d.position.set(x + 0.1 * Math.sin(l.y * 6 + t * 3), y - 0.086, z + (l.x - 0.22) * (1 - k) * 0.54);
        d.rotation.set(-1.39 + 0.08 * Math.sin(t * 2 + i), 0.04, l.rot + 1.57);
        d.scale.set(sz, sz * 1.14, sz * 0.31);
        d.updateMatrix();
        image.setMatrixAt(i, d.matrix);
      }
      image.instanceMatrix.needsUpdate = true;
    }
    skin.opacity = reveal * (0.23 + 0.77 * g.bridge);
    gold.opacity = reveal * (0.59 + 0.41 * g.bridge);
    const band = (i: number, s: number, edge: boolean): Point => {
      const u = i / 32,
        p = pos(u);
      const k = lift(u),
        width = mix(0.16 + range(u, 0.11, 0.45) * 0.34, 0.49, k) * (0.69 + 0.31 * Math.sin(Math.PI * u));
      return [p[0], p[1] + (edge ? 0.039 : -(i % 2 ? 0.13 : 0.056)), p[2] + s * (edge ? 0.052 : width)];
    };
    strip.update((i, s) => band(i, s, false));
    vein.update((i, s) => band(i, s, true));
    lip.update((i, s) => {
      const a = band(i, 1, false);
      a[1] -= s === 1 ? 0 : i % 2 ? 0.13 : 0.18;
      return a;
    });
    under.opacity = reveal * g.bridge;
    for (const { part, red, i } of plates) {
      const u = i / 16,
        k = lift(u);
      part.position.set(...pos(u));
      part.rotation.z = Math.atan2(part.position.y - pos(u + 1 / 16)[1], SPAN / 16);
      part.rotation.x = (1 - k) * Math.sin(i * 3 + t * 2.1) * 0.32;
      part.scale.set(
        1,
        1,
        mix(0.08 + 0.89 * range(u, 0.08, 0.56), 1.29, k) * (0.62 + 0.49 * Math.sin(Math.PI * u)),
      );
      red.opacity = reveal * (0.04 + 0.96 * k);
      red.color.setRGB(0.33 + k * 0.19, 0.54 + k * 0.15, 0.72);
    }
  };
}

export function sparks(scene: T.Group) {
  const count = 140,
    rng = random(33);
  const pts = Array.from({ length: count }, () => [
    rng() * 16 - 8,
    rng() * 8 - 1,
    rng() * 5 - 1.5,
    rng() * TAU,
    rng(),
  ]);
  const g = new T.OctahedronGeometry(1, 0);
  const mat = new T.MeshBasicMaterial({
    color: 0xffdf8d,
    transparent: true,
    opacity: 0.84,
    depthWrite: false,
  });
  const motes = new T.InstancedMesh(g, mat, count);
  motes.frustumCulled = false;
  scene.add(motes);
  const d = new T.Object3D();
  return (time: number, joy: number) => {
    for (let i = 0; i < count; i++) {
      const [x, y, z, b, r] = pts[i];
      const scale = (0.006 + 0.021 * r) * (0.5 + 0.5 * Math.sin(time * (0.89 + r) + b)) ** 3;
      d.position.set(
        x + Math.cos(time * 0.44 + b) * 0.64,
        y + 0.38 * Math.sin(time * 0.49 + b) + joy * (1 - r) * 1.5,
        z,
      );
      d.rotation.set(time + b, time * 0.37, b);
      d.scale.setScalar(scale * (1 + joy * 1.14));
      d.updateMatrix();
      motes.setMatrixAt(i, d.matrix);
    }
    motes.instanceMatrix.needsUpdate = true;
  };
}
