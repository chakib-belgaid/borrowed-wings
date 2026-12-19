import { compression, lift, type printing } from "./printing";
import * as T from "three";
import { foil, group, Sheet, paper, random, type Point } from "./paper";
import { cover } from "./cover";
import { mix, range, smooth } from "../simulation/terrain";
import type { Book } from "../simulation/spreads";
import { leafModel, leaf } from "./maple";

const base = -2.38;
const width = 44,
  depth = 32;
function arch(u: number) {
  return 0.67 * Math.sin(Math.PI * u * 0.94) ** 0.59 - 0.65 * Math.exp(-42 * u);
}
// The desk stays level in world space. A dark linen surface lets the spine,
// stacked page edges and loose leaves read in silhouette from above.
function desk(scene: T.Group) {
  const plane = new T.Mesh(
    new T.PlaneGeometry(980, 1420),
    new T.ShaderMaterial({
      uniforms: { shut: { value: 0 }, grain: { value: paper.map } },
      vertexShader: `varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 p; uniform sampler2D grain;uniform float shut;
      void main(){
       vec2 q=abs(p)-vec2(mix(46.,23.,shut),34.);
       float d=length(max(q,0.));
       float r=length(p*vec2(.73,1.));
       float grainy=texture2D(grain,p*.043).r;
       float a=atan(p.y,p.x);
       vec3 cloth=mix(vec3(.006,.009,.019),vec3(.039,.099,.111),1.-smoothstep(17.,74.,r));
       float pattern=sin(p.x*1.41+sin(p.y*.51))*cos(p.y*1.38);
       cloth*=.51+.91*grainy+.021*pattern;
       vec2 c=mod(p+vec2(floor(p.y/3.)*3.,0.),6.)-3.;
       float waves=smoothstep(.91,1.,sin(length(c)*6.283*1.18))*.024;
       cloth+=vec3(.29,.55,.49)*waves;
       float ring=1.-smoothstep(.03,.094,abs(r-50.));
       ring+=.43*(1.-smoothstep(.03,.094,abs(r-50.8)));
       vec3 rgb=cloth+vec3(.32,.147,.027)*ring*.54;
       rgb*=.34+.66*smoothstep(.0,7.,d);
       gl_FragColor=vec4(rgb,1.);
       #include <colorspace_fragment>
     }`,
    }),
  );
  plane.position.y = base - 3.78;
  plane.rotation.x = -Math.PI / 2;
  scene.add(plane);
  const rng = random(521);
  const map = leafModel(),
    dust = new Sheet();
  for (let i = 0; i < 34; i++) {
    const t = i * 2.39,
      x = (48 + 13 * rng()) * Math.cos(t),
      z = (41 + 10 * rng()) * Math.sin(t);
    if (Math.abs(x) < 46.7 && Math.abs(z) < 35) continue;
    const o = leaf(scene, map);
    o.position.set(x, base - 3.45, z);
    o.rotation.set(-1.51, rng() * 0.16, t);
    o.scale.setScalar(0.7 + rng() * 1.69);
  }
  for (let i = 0; i < 570; i++) {
    const x = (rng() - 0.5) * 173,
      z = (rng() - 0.5) * 114;
    const l = 0.024 + rng() ** 4 * 0.38,
      y = base - 3.73;
    dust.tri([x - l, y, z], [x, y, z - l * 0.57], [x + l, y, z + l], 0xf5c05c, rng());
  }
  dust.mesh(scene, foil);
  return plane.material.uniforms.shut;
}

function boards(root: T.Group, surface: T.Material) {
  const hinge = group(root, 0, base + 0.72, 0);
  const front = group(hinge, 0, -base - 0.72, 0);
  cover(front, base);
  const rng = random(4521);
  for (const s of [-1, 1]) {
    const leaf = s < 0 ? front : root;
    const stack = new Sheet(0.16),
      endpaper = new Sheet(0.18);
    const paint = (x: number, y: number, z: number): Point => [s * x, base + arch(x / width) + y, z];
    for (let i = 0; i < 64; i++) {
      const lo = (width * i) / 64,
        hi = (width * (i + 1)) / 64;
      endpaper.quad(
        paint(lo, 0, -depth),
        paint(hi, 0, -depth),
        paint(hi, 0, depth),
        paint(lo, 0, depth),
        0xffedc4,
        1 - 0.28 * Math.exp(-i * 0.47),
      );
      for (const h of [-1, 1]) {
        for (let l = 0; l < 19; l++) {
          const y = -l * 0.132;
          const z = h * (depth + 0.15 * Math.sin(1.46 * l));
          stack.quad(
            paint(lo, y, z),
            paint(hi, y, z),
            paint(hi, y - 0.134, z),
            paint(lo, y - 0.134, z),
            l % 3 === 0 ? 0xc38d46 : 0xf8d390,
            0.76 + rng() * 0.16,
          );
        }
      }
    }
    for (let i = 0; i < 19; i++) {
      const x = width + 0.13 * Math.cos(i * 1.27),
        y = -i * 0.132;
      stack.quad(
        paint(x, y, -depth),
        paint(x, y, depth),
        paint(x, y - 0.14, depth),
        paint(x, y - 0.14, -depth),
        i % 4 ? 0xffdb9d : 0xc38d46,
      );
    }
    // A linen-wrapped hard cover with a narrow gilded reveal.
    for (const [dy, w, d, t, col] of [
      [-2.61, 45.46, 33.18, 0.87, 0x48322a],
      [-2.44, 45.56, 33.28, 0.21, 0xc98e39],
      [-2.29, 45.46, 33.12, 0.18, 0x98351f],
    ]) {
      const m = paper.clone();
      m.vertexColors = false;
      m.color.set(col);
      m.bumpScale = 0.075;
      const slab = new T.Mesh(new T.BoxGeometry(w, t, d * 2), m);
      slab.position.set(s * w * 0.5, base + dy - t / 2, 0);
      leaf.add(slab);
    }
    endpaper.mesh(leaf, surface);
    stack.mesh(leaf);
  }

  const thread = new Sheet(0.5);
  for (let i = -6; i <= 6; i++) {
    thread.rod(
      [-0.17, base - 0.12, i * 4.8 - 0.4],
      [0.17, base - 0.12, i * 4.8 + 0.4],
      0.12,
      0.12,
      0xba5624,
    );
  }
  const cue: Point[] = [
    [0.14, base - 0.32, 31.7],
    [0.3, base - 2, 33.6],
    [1.76, base - 3.54, 36.1],
    [2.15, base - 3.56, 40.5],
  ];
  for (let i = 0; i < cue.length - 1; i++) {
    const a = cue[i],
      b = cue[i + 1];
    thread.quad(
      [a[0] - 1.15, a[1], a[2]],
      [a[0] + 1.15, a[1], a[2]],
      [b[0] + 1.16, b[1], b[2]],
      [b[0] - 1.16, b[1], b[2]],
      0xcf2418,
    );
  }
  for (const s of [-1, 1])
    thread.tri(
      [2.15, base - 3.55, 40.5],
      [2.15 + s * 1.16, base - 3.55, 40.5],
      [2.15 + s * 1.25, base - 3.55, 42.2],
      0xaf2015,
    );
  thread.mesh(root);
  return hinge;
}

// The page turns around the sewn spine. Integrate a changing tangent along
// the width so the curved sheet keeps the same width throughout the turn.
function leafTurn(root: T.Group, mat: T.Material) {
  const geo = new T.PlaneGeometry(width, 2 * depth, 80, 24);
  const page = new T.Mesh(geo, mat);
  page.frustumCulled = false;
  page.castShadow = true;
  page.receiveShadow = true;
  const position = geo.getAttribute("position");
  root.add(page);
  return (turn: number, dir: number) => {
    page.visible = turn > 0 && turn < 1;
    if (!page.visible) return;
    for (let j = 0; j <= 24; j++) {
      const z = (j / 12 - 1) * depth;
      let x = 0,
        y = base + 0.22;
      const k = turn + Math.sin(turn * Math.PI) * (j / 24 - 0.5) * 0.11;
      for (let i = 0; i <= 80; i++) {
        const u = i / 80;
        const a = Math.PI * k + Math.sin(k * Math.PI) * (0.6 - 1.08 * u);
        if (i) {
          x += (Math.cos(a) * width) / 80;
          y += (Math.sin(a) * width) / 80;
        }
        position.setXYZ(i + j * 81, x * dir, y + arch(u), z);
      }
    }
    position.needsUpdate = true;
    geo.computeVertexNormals();
  };
}

export function binding(scene: T.Scene, camera: T.PerspectiveCamera, press: ReturnType<typeof printing>) {
  const table = group(scene),
    root = group(table);
  const cloth = group(table),
    shut = desk(cloth);
  const hinge = boards(root, press.surface(false));
  const curl = leafTurn(root, press.surface(true));
  const focus = new T.Vector3(),
    forward = new T.Vector3(),
    end = new T.Vector3();
  function display(b: Book | undefined, world: T.Group, subject: T.Vector3) {
    const closed = smooth(b?.cover ?? 0);
    hinge.rotation.z = -Math.PI * closed;
    cloth.position.x = 22.72 * closed;
    shut.value = closed;
    const view = b?.above ?? 0;
    const scale = b?.pop ?? 1;
    lift(world, scale, base + 1.1 - 1.72 * (1 - range(scale, 0, 0.33)), mix(1, compression, view));
    const dial = b?.index === 2 ? b.pages[2].wheel * (1 - view) : 0;
    table.visible = view > 0.001 || dial > 0;
    table.position.y = -1.05 * dial;
    if (b && dial > 0 && !view) {
      press.select(b);
      curl(0, 0);
    }
    if (!b || b.reveal === 0) return subject;
    curl(b.curl, b.turnDir);
    const a = 0.865 + Math.sin(b.clock * 0.37) * 0.011;
    const fov = 36 + 18 * range(camera.aspect, 1.28, 0.46);
    const fit = 24 + 49 / (Math.tan((fov * Math.PI) / 360) * camera.aspect);
    const radius = Math.max(119, fit) + 32 * Math.sin(Math.PI * b.curl);
    const drift = 0.018 * Math.sin(b.clock * 0.31);
    camera.getWorldDirection(forward);
    const distance = forward.dot(end.copy(subject).sub(camera.position));
    focus.copy(camera.position).addScaledVector(forward, Math.max(3, distance));
    // Stand beside a working crease between the book and the player.
    // These are waypoints on a continuous path in either direction.
    const detail = range(b.reveal, 0, 0.235);
    const maple = b.pages[0];
    const path =
      b.index === 0
        ? [maple.anchor, 2.41, maple.anchorZ, maple.anchor < 0 ? 5.75 : -5.75, 4.15, 11.6]
        : b.index === 1
          ? [19.9, 7.46, -7, -13.6, 6.1, 9.2]
          : [0.5, 9.24, -19, 6, 11.15, 29.8];
    const [x, y, z, dx, dy, dz] = path;
    const orbit = b.unfold - 0.5;
    focus.lerp(end.set(x, y + orbit * 1.83, z), detail);
    camera.position.lerp(end.set(x + dx + orbit * 3.13, y + dy - orbit * 1.38, z + dz), detail);
    focus.lerp(end.set(0, 10 * Math.sin(Math.PI * b.curl), 4.4), view);
    camera.position.lerp(end.set(drift * radius, Math.sin(a) * radius, Math.cos(a) * radius + 4.4), view);
    if (b.cover > 0) {
      const pose = range(b.cover, 0.32, 1);
      const swing = Math.sin(Math.PI * closed);
      const final = b.index === 2,
        tall = camera.aspect <= 1;
      const tan = Math.tan((fov * Math.PI) / 360);
      const size = final ? (tall ? 76 : 52) : 43;
      const r = Math.max(size / tan, (final && !tall ? 60 : 31.7) / (tan * camera.aspect));
      const cx = 22.72 + (final && !tall ? 0.425 * r * tan * camera.aspect : 0),
        cz = final ? (tall ? 33 : 8.15) : 5;
      const pitch = 1.177;
      focus.lerp(end.set(cx, 2, cz), pose);
      camera.position.lerp(
        end.set(cx - 0.065 * r, 2 + Math.sin(pitch) * r, cz + Math.cos(pitch) * r),
        pose,
      );
      // Keep the fore edge in frame as it travels over the spine.
      focus.y += 20 * swing;
      camera.position.y += 61 * swing;
    }
    camera.fov = mix(mix(camera.fov, fov, detail), fov, view);
    camera.lookAt(focus);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    return subject.lerp(focus, Math.max(detail, view));
  }
  return { display, table };
}
