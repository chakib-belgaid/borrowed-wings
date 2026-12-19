import * as T from "three";
import { Garden, Towers, hub } from "../simulation/spreads";
import type { Valley } from "../simulation/valley";
import { mix, range } from "../simulation/terrain";
import { group, Sheet, foil, GOLD, TAU, type Point } from "./paper";

// A single hand lamp follows the fox's route on all three pages. Its
// folded shade is opaque, with a soft additive halo behind the brass ribs.
export function lantern(parent: T.Group) {
  const root = group(parent),
    shade = new Sheet(0.86),
    trim = new Sheet(0.6),
    lacquer = new Sheet(0.48);
  const ring = (i: number, h: number, r: number): Point => [
    r * Math.sin((TAU * i) / 10),
    h,
    r * Math.cos((TAU * i) / 10),
  ];
  const profile = [
    [0.62, 0.24],
    [0.49, 0.43],
    [0.06, 0.53],
    [-0.37, 0.46],
    [-0.59, 0.23],
  ];
  for (let i = 0; i < 10; i++) {
    for (let n = 1; n < profile.length; n++) {
      const [y0, r0] = profile[n - 1],
        [y1, r1] = profile[n];
      const a = ring(i, y0, r0),
        b = ring(i + 1, y0, r0),
        c = ring(i + 1, y1, r1),
        d = ring(i, y1, r1);
      const tint = [0, 0xff6820, 0xffd865, 0xfff0a1, 0xff8325][n];
      shade.tri(a, b, d, tint, i % 2 ? 0.89 : 1).tri(b, c, d, tint, i % 2 ? 1.12 : 0.94);
      trim.rod(a, d, 0.011, 0.014, 0xd66a18, 4);
    }
    const a = ring(i, 0.56, 0.45),
      b = ring(i + 1, 0.56, 0.45);
    lacquer.tri(a, b, [0, 0.82, 0], i % 2 ? 0xa2220f : 0xe24515);
    trim.rod(a, b, 0.017, 0.017, GOLD, 4);
  }
  lacquer.rod([0, -0.63, 0], [0, -0.54, 0], 0.26, 0.31, 0xb33513, 10);
  trim.rod([0, 0.71, 0], [0, 0.93, 0], 0.107, 0.018, GOLD);
  trim.rod([0, -0.78, 0], [0, -0.63, 0], 0.068, 0.17, GOLD);
  const silk = new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true });
  shade.mesh(root, silk);
  lacquer.mesh(root);
  trim.mesh(root, foil);
  const knot = group(root, 0, -0.77, 0);
  const ribbon = new Sheet(0.9);
  for (const d of [-1, 1]) {
    ribbon.tri([0, 0, 0], [d * 0.13, -0.39, 0.025], [d * 0.096, -0.75, -0.09], 0xe73a11);
    ribbon.tri([0, 0, 0], [d * 0.096, -0.75, -0.09], [0, -0.57, 0.02], 0xff7c1d);
  }
  ribbon.mesh(knot);
  const glow = new T.Mesh(
    new T.PlaneGeometry(4.5, 4.5),
    new T.ShaderMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      uniforms: { power: { value: 1 } },
      vertexShader: `varying vec2 p;
      void main(){p=uv-.5; vec4 center=modelViewMatrix*vec4(0.,0.,0.,1.);
      gl_Position=projectionMatrix*(center+vec4(position.xy,0.,0.)*length(modelMatrix[0].xyz));}`,
      fragmentShader: `varying vec2 p;uniform float power;
      void main(){float r=dot(p,p);float a=exp(-r*22.)*.28+exp(-r*81.);
      gl_FragColor=vec4(1.,.51,.063,a*power);}`,
    }),
  );
  root.add(glow);
  const light = new T.PointLight(0xff9a32, 3.8, 4.9, 1.35);
  root.add(light);
  return (q: Valley | Garden | Towers, t: number) => {
    let x: number,
      y: number,
      z: number,
      scale = 0.78,
      settle = 0;
    if (q instanceof Garden) {
      const cross = range(q.x, -18, 14);
      x = mix(-11.74, 20.78, cross);
      z = mix(-0.27, -7.4, cross);
      y = Math.max(q.level + 2.61, mix(2.84, 7.36, cross));
      if (q.solved) y += 2 * range(q.time - q.wonAt, 0, 3.2);
    } else if (q instanceof Towers) {
      const cross = range(q.x, hub, 12);
      x = mix(-2.51, 20.58, cross);
      y = mix(2.61, 7.58, cross);
      z = mix(-2.36, -0.86, cross);
      settle = q.solved ? range(q.time - q.wonAt, 0, 1.58) : 0;
      x = mix(x, (q.foxX + q.x) / 2, settle);
      y = mix(y, q.height + 0.85, settle);
      z = mix(z, (q.foxZ + q.z) / 2 + 0.35, settle);
      scale = mix(0.76, 0.49, settle) * (1 - 0.37 * q.wheel);
    } else {
      const cross = range(q.x, -4.25, 4.3);
      x = mix(0.47, 6.34, cross);
      z = mix(-3.2, -4.82, cross);
      y = 2.1 + 0.65 * cross + 0.52 * q.wings;
      if (q.stage === "home") {
        z -= 4.38 * range(q.elapsed, 0.25, 3.12);
        y += 1.19 * range(q.elapsed, 0.25, 3.12);
      }
    }
    const drift = 1 - settle;
    root.position.set(x + drift * 0.27 * Math.cos(t * 1.14), y + drift * 0.18 * Math.sin(t * 1.86), z);
    root.rotation.set(drift * 0.08 * Math.cos(t), t * 0.38, drift * 0.123 * Math.sin(t * 1.22));
    root.scale.setScalar(scale);
    knot.rotation.z = drift * (0.22 + 0.24 * Math.cos(t * 2.35));
    const flicker = 1 + 0.09 * Math.sin(t * 5.2) + 0.048 * Math.sin(t * 8.46);
    glow.material.uniforms.power.value = flicker;
    light.intensity = (4.67 - 2.95 * settle) * flicker;
  };
}
