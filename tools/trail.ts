import * as T from "three";
import { clamp, mix, range } from "../src/simulation/terrain";

// The breeze carries the shade over the right edge, arcs above the spine
// as it turns, then settles over the left page. x/y are screen fractions.
const flights = [
  { from: 24.92, over: 30.68, to: 38.62 },
  { from: 48.6, over: 54.3, to: 62.2 },
];
export function flightPath(t: number) {
  if (t >= 4.07 && t < 10) {
    const k = range(t, 4.07, 10);
    return {
      x: 0.514 + 0.106 * k + 0.032 * Math.sin(1.63 * t),
      y: 0.51 - 0.17 * Math.sin(0.89 * Math.PI * k) + 0.014 * Math.cos(t * 2.6),
      strength: 1 - range(t, 7.77, 10),
      k,
    };
  }
  const part = flights.find(({ from, to }) => t >= from && t <= to);
  if (!part) return;
  const { from, over, to } = part;
  const k = (t - from) / (to - from);
  const a = range(t, from, over - 1.11);
  const cross = range(t, over - 1.83, over + 1.79);
  const land = range(t, over + 1.43, to);
  const low = from < 30;
  const x =
    mix(low ? 0.68 : 0.52, 0.784, a) -
    0.53 * cross +
    land * (low ? 0.41 : 0.45) +
    0.014 * Math.sin(t * 2.7);
  const y =
    0.36 +
    0.15 * Math.sin(1.46 * Math.PI * a) -
    0.098 * Math.sin(Math.PI * cross) +
    0.191 * cross -
    land * 0.215 +
    0.019 * Math.cos(3.43 * t);
  const strength = range(t, from, from + 2.12) * (1 - range(t, to - 2.27, to));
  return { x, y, strength, k };
}

// Fading pinpoints follow the last second of the same path. Positions are
// evaluated from time, so jumping between proof frames leaves no stale trail.
export function afterglow() {
  const count = 178;
  const pos = new T.BufferAttribute(new Float32Array(count * 3), 3);
  const power = new T.BufferAttribute(new Float32Array(count), 1);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", pos);
  geometry.setAttribute("power", power);
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
    attribute float power; varying float intensity;
    void main() {
      intensity = power;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      gl_PointSize=3.+14.*sqrt(power);
    }`,
    fragmentShader: `
    varying float intensity;
    void main(){
      vec2 p=gl_PointCoord-.5;
      float d=dot(p,p);
      float halo=exp(-19.*d)*.19 + exp(-136.*d);
      float glint=exp(-48.*sqrt(abs(p.x*p.y)))*exp(-9.*d);
      gl_FragColor=vec4(1.,.51,.10,(halo+glint)*intensity);
    }`,
  });
  const points = new T.Points(geometry, material);
  points.frustumCulled = false;
  return Object.assign(points, {
    update(t: number, depth: number, strength: number) {
      for (let i = 0; i < count; i++) {
        const dust = i % 4 === 0;
        const age = i / count;
        const old = flightPath(t - age * (dust ? 1.38 : 0.86));
        if (!old) {
          power.setX(i, 0);
          continue;
        }
        const spread = age * (dust ? 0.058 : 0.003);
        const x = old.x - 0.5 + Math.sin(7.7 * t + i * 54.1) * spread * 0.58;
        const y = 0.5 - old.y + spread * (Math.cos(i * 4.45 + t * 3.1) - 1.4);
        pos.setXYZ(i, x, y, -depth - 0.002 - age * 0.002);
        power.setX(
          i,
          clamp(
            (dust ? 1.8 : 0.45) *
              (1 - age) ** 1.5 *
              old.strength ** 2 *
              strength *
              (0.78 + 0.35 * Math.sin(7 * t + i * 1.14)),
          ),
        );
      }
      pos.needsUpdate = power.needsUpdate = true;
    },
  });
}
