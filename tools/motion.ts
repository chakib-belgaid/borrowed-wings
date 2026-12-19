import * as T from "three";

export function pose(camera: T.PerspectiveCamera, subject: T.Vector3) {
  return {
    eye: camera.position.clone(),
    orientation: camera.quaternion.clone(),
    focus: subject.clone(),
  };
}
export type Pose = ReturnType<typeof pose>;

export function place(
  path: Pose[],
  index: number,
  fraction: number,
  camera: T.PerspectiveCamera,
  subject: T.Vector3,
) {
  const a = path[index],
    b = path[index + 1] ?? a;
  camera.position.lerpVectors(a.eye, b.eye, fraction);
  camera.quaternion.slerpQuaternions(a.orientation, b.orientation, fraction);
  camera.updateMatrixWorld();
  subject.lerpVectors(a.focus, b.focus, fraction);
}

// Keep exposure duration constant when switching sample densities. In
// static shots the middle sample suffices. The page and stairs get all seven.
export function taps(speed: number, sweep: boolean) {
  if (sweep || speed > 14) return [0, 1, 2, 3, 4, 5, 6];
  if (speed > 6) return [0, 2, 4, 6];
  if (speed > 0.6) return [0, 3, 6];
  return [3];
}

// Average a short, symmetric interval of the original move. Looking ahead as
// far as we look back avoids introducing a lag behind the fox or the folds.
export function stabilize(path: Pose[], fps: number) {
  const sigma = fps * 0.185;
  const n = Math.ceil(3.75 * sigma);
  const kernel = Array.from({ length: 2 * n + 1 }, (_, i) => Math.exp(-0.5 * ((i - n) / sigma) ** 2));
  return path.map(({ orientation }, i) => {
    const eye = new T.Vector3(),
      focus = new T.Vector3();
    const q = new T.Vector4(0, 0, 0, 0);
    let total = 0;
    for (let j = Math.max(0, i - n); j <= Math.min(i + n, path.length - 1); j++) {
      const sample = path[j],
        w = kernel[j - i + n];
      eye.addScaledVector(sample.eye, w);
      focus.addScaledVector(sample.focus, w);
      // q and -q point the same way. Use the same hemisphere throughout.
      const r = sample.orientation;
      const a = r.dot(orientation) < 0 ? -w : w;
      q.x += r.x * a;
      q.y += r.y * a;
      q.z += r.z * a;
      q.w += r.w * a;
      total += w;
    }
    return {
      eye: eye.divideScalar(total),
      focus: focus.divideScalar(total),
      orientation: new T.Quaternion(q.x, q.y, q.z, q.w).normalize(),
    };
  });
}

// Measure camera motion on stationary marks at the center and corners of
// the focus plane. Units are pixels on the 1080p film, independent of color.
export function motion(path: Pose[]) {
  const lens = 540 / Math.tan(T.MathUtils.degToRad(18));
  const point = new T.Vector3();
  const project = (p: Pose) => {
    const local = point.clone().sub(p.eye).applyQuaternion(p.orientation.clone().invert());
    return new T.Vector2(local.x, local.y).multiplyScalar(-lens / local.z);
  };
  return path.map((p, i) => {
    const depth = p.eye.distanceTo(p.focus);
    const previous = path[Math.max(0, i - 1)];
    const next = path[Math.min(i + 1, path.length - 1)];
    let speed = 0,
      acceleration = 0;
    for (const [x, y] of [
      [0, 0],
      [-768, -432],
      [768, -432],
      [-768, 432],
      [768, 432],
    ]) {
      point
        .set(x / lens, y / lens, -1)
        .multiplyScalar(depth)
        .applyQuaternion(p.orientation)
        .add(p.eye);
      const center = new T.Vector2(x, y);
      const from = project(previous).sub(center),
        to = project(next).sub(center);
      speed = Math.max(speed, from.length(), to.length());
      acceleration = Math.max(acceleration, from.add(to).length());
    }
    return { speed, acceleration };
  });
}
