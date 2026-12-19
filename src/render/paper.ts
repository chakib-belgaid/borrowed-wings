import * as T from "three";
import fiberUrl from "../art/fibers.png";
import horizonUrl from "../art/horizon.png";

export const TAU = Math.PI * 2;
export type Point = [number, number, number];
export const point = (x: number, y: number, z = 0): Point => [x, y, z];
export const vec = (a: Point) => new T.Vector3(...a);
export const xyz = (v: T.Vector3): Point => [v.x, v.y, v.z];
export const lerp = (a: Point, b: Point, k: number) => xyz(vec(a).lerp(vec(b), k));
export function random(seed = 87) {
  let s = seed;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export const paper = new T.MeshStandardMaterial({
  side: T.DoubleSide,
  roughness: 0.92,
  vertexColors: true,
  flatShading: true,
});
export const foil = new T.MeshStandardMaterial({
  side: T.DoubleSide,
  vertexColors: true,
  roughness: 0.37,
  metalness: 0.27,
  emissive: 0x9e530f,
  emissiveIntensity: 0.39,
});
export async function loadPaper() {
  const loader = new T.TextureLoader();
  const [fibers, view] = await Promise.all([loader.loadAsync(fiberUrl), loader.loadAsync(horizonUrl)]);
  view.colorSpace = T.SRGBColorSpace;
  fibers.wrapS = fibers.wrapT = T.MirroredRepeatWrapping;
  fibers.colorSpace = T.SRGBColorSpace;
  fibers.anisotropy = 4;
  paper.map = fibers;
  paper.bumpMap = fibers;
  paper.bumpScale = 0.063;
  paper.needsUpdate = true;
  view.wrapS = T.MirroredRepeatWrapping;
  return view;
}

export function group(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}

// All folded models share one two-sided, fibrous sheet material. Each crease
// splits the normals while keeping the grain continuous across its two faces.
export class Sheet {
  private positions: number[] = [];
  private uv: number[] = [];
  private colors: number[] = [];
  constructor(private grain = 1) {}
  tri(a: Point, b: Point, c: Point, color: number, light = 1) {
    const tint = new T.Color(color).multiplyScalar(light);
    for (const [x, y, z] of [a, b, c]) {
      this.positions.push(x, y, z);
      this.uv.push((x * 0.55 + z * 0.16) * this.grain + 0.2, (y * 0.6 + z * 0.43) * this.grain + 0.18);
      this.colors.push(tint.r, tint.g, tint.b);
    }
    return this;
  }
  quad(a: Point, b: Point, c: Point, d: Point, color: number, light = 1) {
    return this.tri(a, b, c, color, light).tri(a, c, d, color, light * 0.96);
  }
  fan(o: Point, edge: Point[], color: number, contrast = 0.13) {
    for (let i = 0; i < edge.length; i++)
      this.tri(o, edge[i], edge[(i + 1) % edge.length], color, 1 - (i % 2) * contrast);
    return this;
  }
  // Polygonal tubes with independent radii, twist and seams at the joints.
  rod(a: Point, b: Point, r1: number, r2: number, color: number, n = 5, twist = 0.26) {
    const v = vec(b).sub(vec(a)).normalize();
    const u = v
      .clone()
      .cross(Math.abs(v.z) > 0.94 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 0, 1))
      .normalize();
    const w = v.clone().cross(u);
    const ring = (p: Point, r: number, angle: number) =>
      xyz(
        vec(p)
          .addScaledVector(u, r * Math.cos(angle))
          .addScaledVector(w, r * Math.sin(angle)),
      );
    for (let i = 0; i < n; i++) {
      const lo = (TAU * i) / n,
        hi = (TAU * (i + 1)) / n;
      const x = ring(a, r1, lo),
        y = ring(a, r1, hi),
        z = ring(b, r2, hi + twist),
        q = ring(b, r2, lo + twist);
      this.quad(x, y, z, q, color, i % 2 ? 0.83 : 1);
      if (r1) this.tri(a, y, x, color);
      if (r2) this.tri(b, q, z, color);
    }
    return this;
  }
  get vertexCount() {
    return this.positions.length / 3;
  }
  geometry() {
    const g = new T.BufferGeometry();
    const attr = (name: string, arr: number[], size: number) =>
      g.setAttribute(name, new T.Float32BufferAttribute(arr, size));
    attr("position", this.positions, 3);
    attr("color", this.colors, 3);
    attr("uv", this.uv, 2);
    g.computeVertexNormals();
    return g;
  }
  mesh(parent: T.Object3D, mat: T.Material = paper) {
    return mount(parent, this.geometry(), mat);
  }
}
export function mount(parent: T.Object3D, g: T.BufferGeometry, mat: T.Material = paper) {
  const obj = new T.Mesh(g, mat);
  obj.castShadow = mat === paper;
  obj.receiveShadow = true;
  parent.add(obj);
  return obj;
}
export function bead(parent: T.Object3D, pt: Point, r: number, color: number, glow = false) {
  const mat = glow
    ? new T.MeshBasicMaterial({ color })
    : new T.MeshStandardMaterial({ color, roughness: 0.4, flatShading: true });
  const obj = new T.Mesh(new T.IcosahedronGeometry(r, 1), mat);
  obj.position.set(...pt);
  parent.add(obj);
  return obj;
}
export const GOLD = 0xffc963;
export const IVORY = 0xfff8ea;
export const INK = 0x291e1a;
export const RUSSET = 0xfb660e;
export const CINNABAR = 0xeb381e;

// Tapered bands give the gold seams a highlight even when they are edge-on.
export function stroke(p: Sheet, a: Point, b: Point, width: number, c = GOLD, end = 0.2) {
  const off = new T.Vector3(a[1] - b[1], b[0] - a[0], 0).normalize().multiplyScalar(width);
  const d = (x: Point, s: number) => xyz(vec(x).addScaledVector(off, s));
  p.quad(d(a, 1), d(a, -1), d(b, -end), d(b, end), c);
}
export function stream(parent: T.Object3D, material: T.Material, pairs: number) {
  const g = new T.BufferGeometry();
  const pos = new T.BufferAttribute(new Float32Array(pairs * 6), 3).setUsage(T.DynamicDrawUsage);
  const index: number[] = [];
  const uv: number[] = [];
  const colors: number[] = [];
  for (let i = 0; i < pairs; i++) {
    const j = i * 2;
    if (i > 0) index.push(j - 2, j - 1, j, j, j - 1, j + 1);
    uv.push(i * 0.15, 0, i * 0.15, 0.3);
    const col = i % 2 ? 0.85 : 1;
    colors.push(col, col, col, 1, 1, 1);
  }
  g.setIndex(index);
  g.setAttribute("position", pos);
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  const mesh = mount(parent, g, material);
  mesh.frustumCulled = false;
  return {
    mesh,
    update(fn: (i: number, side: number) => Point) {
      for (let i = 0; i < pairs; i++) {
        pos.setXYZ(2 * i, ...fn(i, 1));
        pos.setXYZ(2 * i + 1, ...fn(i, -1));
      }
      pos.needsUpdate = true;
      if (!(material instanceof T.MeshBasicMaterial)) g.computeVertexNormals();
    },
  };
}
