import { Garden, Towers, spillway } from "../simulation/spreads";
import * as T from "three";
import { clamp, range, mix, ground } from "../simulation/terrain";
import type { Valley } from "../simulation/valley";
import type { Point } from "./paper";

export class Orbit {
  yaw = 0;
  pitch = 0.147;
  zoom = 1;
  moved = false;
  reset() {
    this.yaw = 0;
    this.pitch = 0.147;
    this.zoom = 1;
    this.moved = false;
  }
  rotate(dx: number, dy: number) {
    this.yaw += dx;
    this.pitch = clamp(this.pitch + dy, 0.012, 1.31);
    this.moved = true;
  }
  dolly(n: number) {
    this.zoom = clamp(this.zoom * Math.exp(n), 0.44, 1.68);
    this.moved = true;
  }
  steer(x: number, z: number) {
    return {
      x: x * Math.cos(this.yaw) + z * Math.sin(this.yaw),
      z: z * Math.cos(this.yaw) - x * Math.sin(this.yaw),
    };
  }
}

export function follow(canvas: HTMLCanvasElement) {
  const camera = new T.PerspectiveCamera(36, 16 / 9, 0.055, 520);
  const orbit = new Orbit();
  const target = new T.Vector3(),
    desired = new T.Vector3(),
    offset = new T.Vector3();
  let then = -1,
    radius = 0;
  function track(g: Valley, p: Point, studio: boolean) {
    const ratio = canvas.clientWidth / canvas.clientHeight;
    const f = g.wings;
    const narrow = range(ratio, 1.52, 0.62);
    const distance = Math.hypot(p[0], p[2]);
    const start = g.stage === "leaf" || g.stage === "maple";
    const intro = start && !g.explored && !orbit.moved && g.anchorZ === 0;
    const wide = !intro && distance < 7.6 && Math.abs(p[2]) < 4 && !g.free;
    const focus =
      wide && !orbit.moved
        ? (1 - range(distance, 5.6, 7.6)) * (1 - range(Math.abs(p[2]), 1.25, 4)) * (1 - narrow)
        : 0;
    const pitch =
      orbit.pitch +
      (intro ? -0.035 : 0) +
      narrow * 0.085 +
      (orbit.moved ? 0 : f * range(Math.abs(p[2]), 2, 7) * 0.15);
    const arm = mix(intro ? 11.8 : 10.72, 14.4, f) + focus * (1 - f) * 3.45;
    const fov = 36 + 19 * narrow + f * range(ratio, 0.91, 0.47) * 13;
    const frameWings = 12.92 / (ratio * 2 * Math.tan((fov * Math.PI) / 360));
    const length = orbit.zoom * mix(arm * (1 + 0.04 * narrow), Math.max(15.23, frameWings), f);
    const cx = intro
      ? mix(mix(-1.65, -4.04, narrow), p[0] * mix(0.15, 1, narrow), f)
      : mix(p[0], p[0] * 0.15, focus);
    // Keep room for the open fans near the edge of the crossing.
    const margin = Math.max(0, length * ratio * Math.tan((fov * Math.PI) / 360) - 6.64);
    const framed = mix(cx, clamp(cx, p[0] - margin, p[0] + margin), range(f, 0.27, 0.83));
    const cy = mix(
      intro
        ? 1.94 + narrow * (g.stage === "leaf" && g.fold === 0 && g.direction === 0 ? 1.36 : -0.81)
        : 1.55 + focus * 0.36,
      2.13 - 0.16 * (intro ? 1 - narrow : focus),
      f,
    );
    desired.set(framed, p[1] + cy, p[2]);
    const snap = studio || then < 0 || g.time < then;
    const ease = snap ? 1 : 1 - Math.exp(-Math.max(0, g.time - then) * 6.8);
    then = g.time;
    target.lerp(desired, ease);
    radius = mix(radius, length, ease);
    offset.set(
      Math.sin(orbit.yaw) * Math.cos(pitch),
      Math.sin(pitch),
      Math.cos(orbit.yaw) * Math.cos(pitch),
    );
    camera.position.copy(target).addScaledVector(offset, radius);
    // Raise the boom over the other bank and nearby bluffs.
    for (let j = 1; j <= 10; j++) {
      const k = j / 10;
      const x = mix(target.x, camera.position.x, k),
        z = mix(target.z, camera.position.z, k);
      const low = ground(x, z) + 0.39;
      camera.position.y = Math.max(camera.position.y, target.y + (low - target.y) / k);
    }
    camera.aspect = ratio;
    camera.fov = fov;
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }
  let chapterPitch = 0.4;
  function trackSpread(q: Garden | Towers, snap: boolean) {
    const ratio = canvas.clientWidth / canvas.clientHeight;
    const slim = range(ratio, 1.31, 0.46);
    const pond = q instanceof Garden;
    const dam = pond ? q.spillView : 0;
    const wheel = q instanceof Towers ? q.wheel : 0;
    const span = q instanceof Towers ? q.bridge : 0;
    const height = pond ? q.level : q.height;
    const pitch = orbit.moved ? orbit.pitch : (pond ? 0.38 : 0.264) + slim * 0.14;
    const tilt = mix(pitch, 1.117, wheel);
    const focus = q instanceof Towers && q.aligned && q.x > 3 && q.x < 16 ? 1 : 0;
    const u = orbit.moved ? 0 : (pond ? 1.9 : focus ? 2.36 : 1.55) * (1 - slim);
    desired.set(q.x + u, height + 1.48, q.z);
    if (wheel) desired.lerp(new T.Vector3(2.89, 2.4, -4.85), wheel);

    const length = mix(
      (pond ? 16.8 : 15.5) + span * 1.6 + slim * 3.3,
      Math.max(57.5, 4 + 26.6 / (ratio * Math.tan(((36 + 19 * slim) * Math.PI) / 360))),
      wheel,
    );
    const instant = snap || then < 0 || q.time < then;
    const ease = instant ? 1 : 1 - Math.exp(-Math.max(0, q.time - then) * 6.8);
    then = q.time;
    target.lerp(desired, ease);
    radius = mix(radius, length * mix(orbit.zoom, 1, wheel), ease);
    chapterPitch = mix(chapterPitch, tilt, ease);
    const yaw = Math.atan2(Math.sin(orbit.yaw), Math.cos(orbit.yaw)) * (1 - wheel);
    camera.position
      .copy(target)
      .addScaledVector(
        offset.set(
          Math.sin(yaw) * Math.cos(chapterPitch),
          Math.sin(chapterPitch),
          Math.cos(yaw) * Math.cos(chapterPitch),
        ),
        radius,
      );
    if (pond && camera.position.z > spillway && target.z < spillway) {
      // Clear the retaining wall when rowing close to the front bank.
      const k = (spillway - target.z) / (camera.position.z - target.z);
      camera.position.y = Math.max(camera.position.y, target.y + (6.85 - target.y) / k);
    }
    camera.aspect = ratio;
    camera.fov = 36 + 19 * slim;
    // Travel over the lip before looking back at the red sluice. Use the
    // fold coordinate so a reversal retraces the same shot without a cut.
    if (dam && pond) {
      const size = Math.max(27.5, 10.45 / (ratio * Math.tan((camera.fov * Math.PI) / 360)));
      const arc = Math.sin(dam * Math.PI);
      const angle = 0.29 - 0.1 * range(q.dam, 0.34, 0.57);
      desired.set(0, 0.39 + 1.6 * (1 - range(q.dam, 0.319, 0.46)), spillway + 0.74);
      camera.position.lerp(
        offset.set(-size * 0.21, 0.5 + size * Math.sin(angle), spillway + size * Math.cos(angle)),
        dam,
      );
      camera.position.y += arc * 12.3;
      camera.lookAt(desired.lerp(target, 1 - dam));
    } else camera.lookAt(target);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }
  const ray = new T.Raycaster();
  function aim(px: number, py: number, floor?: (x: number, z: number) => number) {
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(
      new T.Vector2(((px - r.left) * 2) / r.width - 1, 1 - ((py - r.top) * 2) / r.height),
      camera,
    );
    const point = new T.Vector3();
    for (let i = 0; i < 110; i++) {
      ray.ray.at(0.25 + i * 0.36, point);
      if (point.y <= (floor ?? ground)(point.x, point.z) + 0.08) break;
    }
    return { x: point.x, z: point.z, y: Math.max(1.37, ground(point.x, point.z) + 1.2) };
  }
  function project(v: T.Vector3) {
    const c = v.clone().project(camera);
    return {
      x: canvas.offsetLeft + (0.5 + 0.5 * c.x) * canvas.clientWidth,
      y: canvas.offsetTop + (0.5 - 0.5 * c.y) * canvas.clientHeight,
      visible: Math.abs(c.x) < 1 && Math.abs(c.y) < 1 && Math.abs(c.z) < 1,
    };
  }
  return { track, trackSpread, camera, orbit, project, aim };
}
