import * as T from "three";
import { WATER, range } from "../simulation/terrain";
import { group, IVORY, Sheet, type Point, TAU, random, lerp, paper } from "./paper";

// A layered outcrop feeding a continuous pleated sheet into the headwater.
function falls(world: T.Group) {
  const root = group(world, 1.3, WATER, -29.65);
  const rock = new Sheet(0.32),
    stream = new Sheet(0.43);
  const rng = random(847);
  for (let i = 0; i < 38; i++) {
    const a = (TAU * i) / 38;
    const r = 5.34 + rng() * 1.97;
    const x = Math.cos(a) * r,
      z = Math.sin(a) * r * 0.67 - 3.1;
    const h = 4.4 + rng() * 2.9 + Math.abs(x) * 0.21;
    const top: Point = [x, h, z - 1.6];
    if (Math.abs(x) < 3.8 && z > -2.6) continue;
    const rim: Point[] = Array.from({ length: 7 }, (_, k) => {
      const v = (TAU * k) / 7;
      return [x + Math.cos(v) * 2.12, h - 0.24 - 0.73 * rng(), z + Math.sin(v) * 1.86 - 1.25];
    });
    rock.fan(top, rim, 0xa2ae7a);
    const foot: Point = [x, -0.76, z + 0.72];
    for (let k = 0; k < rim.length; k++) {
      const p = rim[k],
        q = rim[(k + 1) % rim.length];
      const l = lerp(p, foot, 0.3),
        j = lerp(q, foot, 0.3);
      l[2] += 0.64;
      j[2] += 0.64;
      const low = (a: Point): Point => [a[0], -0.45, a[2] + 1.11];
      rock
        .quad(p, q, j, l, 0x657d63, 0.8 + rng() * 0.23)
        .quad(l, j, low(j), low(l), 0x35565a, 0.86 + rng() * 0.22);
    }
  }
  rock.mesh(root);
  const bands = 54;
  let prev: Point[] = [];
  for (let i = 0; i <= bands; i++) {
    const k = i / bands - 0.5;
    const f = i % 2 ? 0.13 : -0.094;
    const tip = 5.64 + 0.18 * Math.cos(8 * k) + 0.078 * rng();
    const edge: Point[] = [
      [k * 6.38, tip + 0.32, -6],
      [k * 6.13, tip, -2.1 + f],
      [k * 6.19, tip - 0.34, -1.69 + f],
      [k * 6.53, tip - 1.08, -1.35 + f],
      [k * 6.94, 1.64, -0.83 + f * 0.79],
      [k * 7.26, 0.56, -0.11 + f],
      [k * 7.5, -0.28, 0.19 + f],
    ];
    if (prev.length)
      for (let j = 1; j < edge.length; j++) {
        const color =
          j === 2
            ? 0xf9fde6
            : j === 6
              ? 0xd4e7e1
              : [0x729fc7, 0x83bcd5, 0x47799f, 0xbedde7, 0x467796][i % 5];
        stream.quad(prev[j - 1], prev[j], edge[j], edge[j - 1], color, i % 2 ? 0.92 : 1.26);
      }
    prev = edge;
  }
  const face = paper.clone();
  face.emissive.set(0x1b2b45);
  stream.mesh(root, face);
  const spray = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshStandardMaterial({ color: 0xfff9ec, flatShading: true }),
    215,
  );
  spray.frustumCulled = false;
  root.add(spray);
  const temp = new T.Object3D();
  const marks = Array.from({ length: spray.count }, () => [rng() - 0.5, rng(), rng()]);
  return (t: number, eye: T.Vector3) => {
    root.visible = eye.z > -29.7 || Math.abs(eye.x - 1.3) > 11;
    if (!root.visible) return;
    for (const [i, [u, q, b]] of marks.entries()) {
      const fall = i < 73;
      const k = (q + t * (fall ? 0.66 : 1.08)) % 1;
      const phase = Math.sin(Math.PI * k);
      if (fall) {
        temp.position.set(u * (6.37 + 0.85 * k), 5.31 * (1 - k * k), -1.21 + 0.42 * k + 0.68 * k * k);
        temp.scale.set(0.023 + 0.042 * b, 0.29 + 0.57 * b, 0.015).multiplyScalar(phase);
        temp.rotation.set(-0.249, 0, u * 0.14);
      } else {
        temp.position.set(u * 7.1, phase * (0.31 + 0.64 * b) - 0.11, 0.02 + k * (b + 0.27));
        temp.scale.set(0.31, 0.28, 0.59).multiplyScalar(phase * (0.29 + q));
        temp.rotation.set(k * 7.23, u * 8, b * 6);
      }
      temp.updateMatrix();
      spray.setMatrixAt(i, temp.matrix);
    }
    spray.instanceMatrix.needsUpdate = true;
  };
}

function cranes(world: T.Group) {
  const body = new Sheet(),
    wing = new Sheet();
  const tail: Point = [-1.14, 0.42, 0],
    head: Point = [0.884, 0.68, 0],
    neck: Point = [0.38, 0.05, 0];
  for (const s of [-1, 1]) {
    const p: Point = [-0.4, 0.03, 0.17 * s],
      q: Point = [0.31, 0, 0.14 * s],
      tip: Point = [-0.016, 0.34, 0];
    const throat: Point = [0.51, 0.02, 0.048 * s],
      cheek: Point = [0.94, 0.634, 0.046 * s];
    body
      .tri(p, tail, [-0.01, -0.16, 0], 0xf4ddae)
      .tri(q, p, tip, IVORY)
      .tri(q, p, [0, -0.17, 0], 0xffdea6)
      .tri(p, tail, tip, 0xfff8de)
      .tri(q, throat, tip, IVORY)
      .tri(neck, head, throat, 0xe8c786)
      .tri(head, throat, cheek, IVORY)
      .tri(head, cheek, [1.22, 0.42, 0], 0xaa330e);
  }
  const joint: Point = [-0.34, 0, 0.04],
    front: Point = [0.39, 0, 0.05],
    ridge: Point = [-0.17, 0.13, 0.69];
  const tip: Point = [-0.48, 0.36, 1.46];
  wing
    .tri(joint, front, ridge, 0xf6d9a8)
    .tri(front, ridge, tip, 0xfffcf4)
    .tri(ridge, joint, tip, IVORY)
    .tri(ridge, [-0.63, 0.19, 0.89], joint, 0xffedd7)
    .tri(ridge, [-0.63, 0.19, 0.89], tip, 0xfff9ec)
    .tri(ridge, [-0.45, 0.31, 1.14], tip, 0x75392a);
  const geometry = body.geometry(),
    fan = wing.geometry();
  const birds = Array.from({ length: 5 }, (_, i) => {
    const bird = group(world);
    bird.scale.setScalar(0.79 + 0.23 * Math.sin(i * 9.62));
    const torso = new T.Mesh(geometry, paper);
    torso.castShadow = true;
    bird.add(torso);
    const wings = [-1, 1].map((s) => {
      const w = new T.Mesh(fan, paper);
      w.scale.z = s;
      w.castShadow = true;
      bird.add(w);
      return w;
    });
    return { bird, wings };
  });
  return (time: number, eye: T.Vector3) => {
    for (const [i, { bird, wings }] of birds.entries()) {
      const a = 0.219 * time - i * 0.412;
      const x = Math.sin(a) * 6.93,
        z = 20.73 + Math.cos(a) * 6.32;
      bird.position.set(x, 5.64 + Math.sin(a * 2.15 + i * 0.24) * 1.22 + i * 0.68, z);
      bird.rotation.y = a;
      bird.rotation.z = 0.058 * Math.sin(time * 2.61 + i * 0.72);
      const flap = 0.37 * Math.sin(time * 3.1 + i * 0.7) - 0.16;
      wings[0].rotation.x = -flap;
      wings[1].rotation.x = flap;
      bird.scale.setScalar(
        (0.73 + 0.16 * Math.sin(i * 9.62)) * range(eye.distanceTo(bird.position), 2.1, 6.11),
      );
    }
  };
}
export function riverEnds(world: T.Group) {
  const upper = falls(world),
    lower = cranes(world);
  return (time: number, eye: T.Vector3) => {
    upper(time, eye);
    lower(time, eye);
  };
}
