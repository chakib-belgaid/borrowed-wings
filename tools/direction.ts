import * as T from "three";
import { type Book, Garden, Towers, spillway } from "../src/simulation/spreads";
import { shot } from "./replay";
import { orbitTime } from "./timing";
import { mix, range, smooth } from "../src/simulation/terrain";
import { afterglow, flightPath } from "./trail";

// A single boom moves from each player mark to the whole book. Ease the
// logarithm of the radius: equal intervals change the apparent scale equally.
function crane(b: Book, camera: T.PerspectiveCamera, subject: T.Vector3) {
  const page = b.index,
    exit = b.turnDir !== 0 || b.ending;
  const r = b.reveal;
  if (!r || b.cover) return;
  const [x, y, z, arm, pitch] =
    page === 0
      ? exit
        ? [0.675, 1.91, 0.64, 14.17, 0.147]
        : [-1.65, 1.94, 0.64, 11.8, 0.112]
      : page === 1
        ? exit
          ? [23.76, 6.13, -7, 16.8, 0.38]
          : [-16.1, 1.48, 5, 16.8, 0.38]
        : exit
          ? [21.32, 6.48, 0, 17.1, 0.264]
          : [-5.45, 1.48, 0.47, 15.5, 0.264];
  const dip = Math.sin(Math.PI * b.turning) ** 2;
  const bend = Math.sin(r * Math.PI) ** 2;
  const wide = smooth(r);
  const orbit = shot(orbitTime(b.clock));
  const tilt = mix(pitch, 0.865 + Math.sin(b.clock * 0.37) * 0.011, wide);
  const yaw =
    (page === 0 ? -0.31 : page === 1 ? -0.27 : 0.25) * bend * (exit ? -1 : 1) +
    mix(orbit.yaw, 0.024 * Math.sin(b.clock * 0.31), wide);
  const close = arm * orbit.zoom;
  const radius = close * (119 / close) ** wide + dip * 30;
  const target = new T.Vector3(
    mix(x, 0, wide),
    mix(y, 0, wide) + 10 * dip + (page === 2 ? 2.36 : 1.04) * bend,
    mix(z, 4.4, wide) - (page === 2 ? 7.3 : 2.9) * bend,
  );
  const eye = new T.Vector3().setFromSphericalCoords(radius, Math.PI / 2 - tilt, yaw).add(target);
  // Follow the orbit through the crease. The interactive camera would
  // otherwise pull towards a close-up and immediately retreat again.
  frame(camera, subject, eye, target, 1);
}

function frame(
  camera: T.PerspectiveCamera,
  subject: T.Vector3,
  eye: T.Vector3,
  target: T.Vector3,
  k: number,
) {
  const prior = camera.quaternion.clone();
  camera.position.lerp(eye, k);
  camera.lookAt(target);
  camera.quaternion.slerp(prior, 1 - k);
  camera.updateMatrixWorld();
  subject.lerp(target, k);
}

// Anticipate the moving sheet. The interactive camera reacts to the fold
// itself, but the film can start the move before the player pulls the crease.
function panorama(b: Book, t: number, camera: T.PerspectiveCamera, subject: T.Vector3) {
  const q = b.current;
  const orbit = shot(orbitTime(b.clock));
  if (q instanceof Garden && t >= 41.45 && t <= 47.95) {
    // Both the raft and its passengers move during docking. Let them
    // cross the frame as we rise, without chasing the leap to the lily.
    const u = range(t, 42.04, 44.41) * (1 - range(t, 45.21, 47.64));
    const k = range(t, 41.45, 42.02) * (1 - range(t, 47.38, 47.95));
    const dock = range(t, 41.68, 42.4) * (1 - range(t, 43.72, 44.52));
    const target = new T.Vector3(mix(q.x + 1.9, 8.85, dock), q.level + 1.48, q.z);
    const eye = new T.Vector3()
      .setFromSphericalCoords(16.8 * orbit.zoom, Math.PI / 2 - 0.38, orbit.yaw)
      .add(target);
    const lean = mix(0.295, 0.19, range(q.dam, 0.23, 0.62));
    target.lerp(new T.Vector3(0, 0.4 + 1.47 * range(q.dam, 0.53, 0.25), spillway + 0.74), u);
    eye.lerp(new T.Vector3(-5.78, 0.5 + 27.5 * Math.sin(lean), spillway + 27.5 * Math.cos(lean)), u);
    eye.y += Math.sin(Math.PI * u) * 8.25;
    frame(camera, subject, eye, target, k);
  }
  if (q instanceof Towers && t >= 62.01 && t <= 73.21) {
    const u = range(t, 62.12, 63.81) * (1 - range(t, 71.49, 73.09));
    const k = range(t, 62.01, 62.58) * (1 - range(t, 72.79, 73.21));
    const target = new T.Vector3(q.x + 1.55, q.height + 1.48, q.z).lerp(
      new T.Vector3(2.89, 2.4, -4.85),
      u,
    );
    const arm = orbit.zoom * 15.5;
    const eye = new T.Vector3()
      .setFromSphericalCoords(
        arm * (57.5 / arm) ** u,
        Math.PI / 2 - mix(0.264, 1.117, u),
        orbit.yaw * (1 - u),
      )
      .add(target);
    frame(camera, subject, eye, target, k);
  }
}

export function compose(b: Book, time: number, camera: T.PerspectiveCamera, subject: T.Vector3) {
  crane(b, camera, subject);
  panorama(b, time, camera, subject);
}

export function director() {
  const dust = afterglow();
  const aim = new T.Vector3();
  return (b: Book, time: number, camera: T.PerspectiveCamera, subject: T.Vector3, carrier: T.Group) => {
    const lamp = carrier.children[0];
    const path = flightPath(time);
    dust.visible = false;
    if (!path) {
      // The lantern stays with the friends as the last page folds shut.
      if (b.cover || b.ending) lamp.scale.multiplyScalar(1 - range(b.reveal, 0.08, 0.51));
      return;
    }
    const { x, y, strength, k } = path;
    const distance = camera.position.distanceTo(subject);
    const near = mix(0.82, 0.6, Math.sin(Math.PI * b.turning) ** 2);
    const depth = distance * near;
    const height = 2 * depth * Math.tan(T.MathUtils.degToRad(camera.fov / 2));
    const width = height * camera.aspect;
    const size = height * (0.057 + 0.023 * Math.sin(k * Math.PI) ** 2);
    aim.set((x - 0.5) * width, (0.5 - y) * height, -depth).applyMatrix4(camera.matrixWorld);
    lamp.position.lerp(aim, strength);
    lamp.scale.setScalar(mix(lamp.scale.x, size, strength));
    const heading = new T.Quaternion().setFromEuler(
      new T.Euler(
        -0.82 * Math.asin(camera.matrixWorld.elements[9]),
        0.53 * time,
        -0.21 * Math.cos(2 * Math.PI * k) + 0.085 * Math.sin(2.7 * time),
      ),
    );
    lamp.quaternion.slerp(heading, strength);
    if (time < 10) lamp.scale.multiplyScalar(range(time, 4.07, 5.08));
    // Keep detail on both the brass ribs and the curved paper below.
    subject.lerp(lamp.position, 0.57 * strength);
    if (!dust.parent) carrier.add(dust);
    dust.visible = true;
    dust.position.copy(camera.position);
    dust.quaternion.copy(camera.quaternion);
    dust.scale.set(width, height, height);
    dust.update(time, depth / height, strength);
  };
}
