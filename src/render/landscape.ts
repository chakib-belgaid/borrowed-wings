import * as T from "three";
import { bank, land, range, mix, WATER } from "../simulation/terrain";
import { Sheet, paper, type Point, random, TAU, lerp } from "./paper";

// A far horizon only. All the closer ridge lines, trees, water and land have
// their own geometry and parallax. The horizontal mapping closes at the rear.
export function atmosphere(scene: T.Scene, horizon: T.Texture) {
  const twilight = { value: 0 };
  const sky = new T.Mesh(
    new T.SphereGeometry(164, 48, 30),
    new T.ShaderMaterial({
      uniforms: { twilight, panorama: { value: horizon } },
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `
    varying vec3 ray;
    void main(){
      ray=position;
      gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*ray,1.);
    }`,
      fragmentShader: `
    varying vec3 ray;
    uniform sampler2D panorama; uniform float twilight;
    void main(){
      vec3 v=normalize(ray);
      float u=atan(v.x,-v.z)*.31830989+.31;
      float y=.279+1.13*asin(clamp(v.y,-1.,1.));
      vec3 rgb=texture2D(panorama,vec2(u,y)).rgb;
      rgb=mix(rgb,vec3(.39,.575,.667),smoothstep(.88,1.63,y));
      rgb=mix(vec3(.82,.716,.53),rgb,smoothstep(-.05,.15,y));
      vec3 dusk=mix(vec3(.69,.271,.13),vec3(.039,.042,.179),smoothstep(.15,.83,y));
      float moon=distance(v,normalize(vec3(-.32,.26,-1.)));
      rgb=mix(rgb,rgb*vec3(.25,.22,.32)+dusk*.56+vec3(1.,.71,.32)*(1.-smoothstep(.08,.084,moon)),twilight);
      gl_FragColor=vec4(rgb,1.);
      #include <colorspace_fragment>
    }`,
    }),
  );
  sky.frustumCulled = false;
  sky.renderOrder = -1000;
  scene.add(sky);
  scene.fog = new T.Fog(0x91a9ad, 12, 72);
  return { twilight, sky };
}

// Turn each set of ridges into the flanks of a pleated mountain. Long
// diagonal scores join the crest and the foothills instead of a noise grid.
export function ridges(world: T.Group) {
  const rng = random(273);
  for (let layer = 0; layer < 3; layer++) {
    const color = [0x286168, 0x267481, 0x3c7581][layer];
    const ranges = new Sheet(0.13);
    for (let n = 0; n < 21; n++) {
      const angle = ((n + 0.33 * layer + rng() * 0.3) / 21) * TAU;
      const R = 34 + layer * 12 + rng() * 6;
      const x = Math.cos(angle) * R,
        z = Math.sin(angle) * R * 1.35;
      const a = angle + rng() * 0.73;
      const scale = 7.6 + layer * 2.7 + rng() * 5.1;
      const high = (5.6 + layer * 2.45 + rng() * 5.8) * mix(0.2, 1, range(Math.abs(x), 4, 23));
      const ridge = (f: number, offset: number, height: number): Point => [
        x + Math.sin(a) * f * scale + Math.cos(a) * offset * scale,
        height,
        z - Math.cos(a) * f * scale + Math.sin(a) * offset * scale,
      ];
      let prev: Point[] = [];
      for (let j = 0; j <= 32; j++) {
        const f = j / 16 - 1;
        const k = 1 - Math.abs(f) ** 1.27;
        const h = k * high * (0.89 + 0.065 * Math.sin(14 * f) + 0.054 * rng());
        const d = j % 2 === 0 ? 0.199 : -0.183;
        const w = Math.cos(f * Math.PI * 0.51);
        const top = ridge(f, 0.063 * Math.sin(f * 13) + d * 0.42, h);
        const line: Point[] = [
          ridge(1.33 * f, 0.79 * w, -3.3),
          top,
          ridge(f * 1.09 - 0.12 * w, (-0.29 + d) * w, h * 0.64),
          ridge(f * 1.24 - 0.24 * w, (-0.64 + d * 1.47) * w, h * 0.295),
          ridge(f * 1.47 - 0.43 * w, (-1 + d) * w, -2.36),
        ];
        if (j) {
          for (let i = 1; i < line.length; i++)
            ranges.quad(
              prev[i - 1],
              prev[i],
              line[i],
              line[i - 1],
              color,
              (j % 2 ? 0.88 : 1.04) * (1.12 - 0.073 * i),
            );
          const p = prev[1];
          ranges.quad(p, top, lerp(top, line[2], 0.013), lerp(p, prev[2], 0.017), 0xffd185, 0.86);
        }
        prev = line;
      }
    }
    const m = paper.clone();
    m.bumpScale = 0.021;
    m.fog = false;
    m.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <fog_fragment>",
        `
       float h = length(vViewPosition);
       float high = (vec4(vViewPosition,0.) * viewMatrix).y;
       float mist=.21+.57*smoothstep(34.,103.,h)+.21*smoothstep(-6.,4.,high);
       gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(vec3(.35,.47,.49),vec3(.92,.73,.52),smoothstep(54.,88.,h)),mist*mist*.8);
     `,
      );
    };
    const mesh = ranges.mesh(world, m);
    mesh.receiveShadow = false;
  }
}

function ledge(world: T.Group, s: number) {
  const rng = random(s < 0 ? 273 : 823);
  const cap = new Sheet(0.32),
    edge = new Sheet(0.4),
    paperCuts = new Sheet(0.82);
  const n = 204;
  const strip: Point[][] = [];
  const rocks: Point[][] = [];
  const tints = [0xfeedd0, 0xfde5b5, 0xe3cc97, 0xb6b677, 0x8e995e, 0x657961, 0x475f57];
  const base = [0, -0.095, -0.214, -0.385, -0.555, -0.84, -1.06, -2.14];
  for (let i = 0; i <= n; i++) {
    const z = (i - n * 0.5) * 0.32;
    const x = bank(s, z);
    const height = land(x, z);
    const row: Point[] = [];
    const dz = 0.076 * (rng() - 0.5);
    const noise = 0.072 * (rng() - 0.5);
    for (let j = 0; j <= 28; j++) {
      const u = j / 28;
      const v = j === 0 ? 0 : (rng() - 0.5) * 0.15;
      const a = x + s * (noise + u ** 1.34 * 25 + v);
      const b = z + dz + (j === 0 ? 0 : (rng() - 0.5) * 0.195);
      const y = land(a, b) + (0.024 + 0.036 * range(j, 1, 6)) * (rng() - 0.5) + noise * (j === 0 ? 1 : 0);
      row.push([a, y, b]);
    }
    strip.push(row);
    const side = [row[0]];
    for (let j = 1; j < base.length; j++) {
      const wave = Math.sin(z * 1.71 + j * 1.05) * 0.078 + Math.sin(z * 4.94 - j * 0.927) * 0.068;
      const dx = 0.068 + j * -0.037 + (0.176 + 0.03 * j) * (rng() - 0.5) + wave;
      side.push([
        x + s * dx,
        j === base.length - 1 ? base[j] : height + base[j] + wave * 0.46 + (rng() - 0.5) * 0.047,
        z + dz + (rng() - 0.5) * 0.146,
      ]);
    }
    rocks.push(side);
  }
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j < strip[i].length; j++) {
      const lo = strip[i - 1],
        hi = strip[i];
      const a = lo[j - 1],
        b = hi[j - 1],
        c = hi[j],
        d = lo[j];
      const gr = Math.max(range(j, 6, 21), range(Math.abs(a[2]), 4, 17) * 0.97);
      const value = (0.92 + 0.067 * rng()) * (1 - 0.39 * gr);
      const tint = new T.Color(0xfff0d7).lerp(new T.Color(0x77988a), Math.sqrt(gr)).getHex();
      if (s > 0) cap.tri(a, b, d, tint, value).tri(d, b, c, tint, value * 0.997);
      else cap.tri(d, b, a, tint, value).tri(c, b, d, tint, value * 0.997);
    }
    for (let j = 0; j < base.length - 1; j++) {
      const a = rocks[i - 1][j],
        b = rocks[i][j],
        c = rocks[i][j + 1],
        d = rocks[i - 1][j + 1];
      const protrude = (0.09 + 0.19 * rng()) * (j === 6 ? 0.77 : 1);
      const lip = (q: Point, amount: number): Point => [
        q[0] - s * amount,
        q[1] - 0.014 - 0.024 * rng(),
        q[2] - 0.026,
      ];
      const f = lip(b, protrude),
        e = lip(a, protrude * 0.71);
      const tone = 0.79 + 0.23 * rng();
      edge.tri(a, b, d, tints[j], tone * 0.72).tri(d, b, c, tints[j], tone * 0.64);
      edge.tri(a, b, e, tints[j], tone).tri(e, b, f, tints[j], tone * 1.07);
      edge.tri(e, f, d, tints[j], 0.56).tri(f, c, d, tints[j], 0.49);
      if (j < 5) {
        const underside: Point = [f[0] + s * 0.022, f[1] - 0.031, f[2]];
        paperCuts.tri(e, f, underside, tints[Math.max(0, j - 1)], 1.08);
        if (rng() < 0.5) {
          const tip = lip(lerp(f, e, rng()), rng() * 0.1);
          paperCuts.tri(f, tip, lerp(f, e, 0.24), tints[j], 1.09);
        }
      }
    }
  }
  // Exposed cuts run down to the book instead of an infinite terrain skirt.
  const sides = [strip[0], strip[n], strip.map((r) => r[28])];
  for (const row of sides) {
    for (let i = 1; i < row.length; i++) {
      const a = row[i - 1],
        b = row[i];
      const lower = (pt: Point, t: number): Point => [pt[0], mix(pt[1], -2.23, t), pt[2]];
      for (let j = 0; j < 7; j++) {
        edge.quad(
          lower(a, j / 7),
          lower(b, j / 7),
          lower(b, (j + 1) / 7),
          lower(a, (j + 1) / 7),
          tints[j],
          0.76,
        );
      }
    }
  }
  if (s === 1) {
    for (const z of [-32.65, 32.65]) {
      for (let j = 0; j < 12; j++) {
        const a = bank(-1, z) - 0.35,
          b = bank(1, z) + 0.35;
        const lo = mix(a, b, j / 12),
          hi = mix(a, b, (j + 1) / 12);
        edge.quad(
          [lo, -1.31, z],
          [hi, -1.31, z],
          [hi, -2.36, z],
          [lo, -2.36, z],
          0x274275,
          j % 2 ? 0.87 : 1.04,
        );
      }
    }
  }
  const surface = paper.clone();
  surface.bumpScale = 0.098;
  surface.color.setRGB(1, 1.035, 1.105);
  cap.mesh(world, surface).castShadow = false;
  edge.mesh(world);
  paperCuts.mesh(world);
}

export function shores(world: T.Group) {
  for (const s of [-1, 1]) ledge(world, s);
  const rng = random(3889);
  const rocks = new Sheet(0.34);
  for (let i = 0; i < 115; i++) {
    const s = i % 2 ? 1 : -1,
      z = (rng() - 0.5) * 63;
    if (Math.abs(z) < 5) continue;
    const x = bank(s, z) - s * (0.24 + rng() * 0.54);
    const h = 0.29 + rng() * 0.72,
      r = 0.36 + rng() * 0.58;
    const a: Point = [x + s * 0.2, WATER - 0.23, z];
    const peak: Point = [x + 0.14 * s, h + WATER, z - 0.31];
    const rim: Point[] = Array.from({ length: 7 }, (_, i) => [
      x + Math.cos((i * TAU) / 7) * r * 0.78,
      WATER + 0.41 * h + (rng() - 0.53) * 0.21,
      z + Math.sin((i * TAU) / 7) * r,
    ]);
    rocks.fan(peak, rim, 0x718578, 0.25).fan(a, rim, 0x415a56, 0.27);
  }
  rocks.mesh(world);
}
