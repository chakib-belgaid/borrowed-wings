import * as T from "three";
import { paper, stream } from "./paper";
import { clamp, mix } from "../simulation/terrain";

// Advance the ribbon in world space so turning the wearer doesn't turn
// every fold at once. Each joint follows its moving neighbor at fixed length.
export function scarfTails(neck: T.Group, silk: number) {
  const count = 15,
    cloth = paper.clone();
  cloth.color.set(silk);
  const tails = [0, 1].map((k) => ({
    ribbon: stream(neck, cloth, count),
    length: (k ? 1.49 : 2.08) / (count - 1),
    joints: Array.from({ length: count }, () => new T.Vector3()),
  }));
  tails[0].ribbon.mesh.name = "scarf";
  const previous = new T.Vector3(),
    now = new T.Vector3(),
    velocity = new T.Vector3();
  const axis = new T.Vector3(),
    relative = new T.Vector3(),
    tangent = new T.Vector3();
  const local = new T.Vector3(),
    across = new T.Vector3(),
    up = new T.Vector3(0, 1, 0);
  const inverse = new T.Matrix4(),
    delta = new T.Vector3();
  let last = -1;
  return (time: number, lift: number, pace: number, stride: number) => {
    neck.updateWorldMatrix(true, false);
    inverse.copy(neck.matrixWorld).invert();
    now.setFromMatrixPosition(neck.matrixWorld);
    const dt = time - last;
    const snapped =
      last < 0 || dt < 0 || dt > 0.23 || now.distanceToSquared(previous) > (dt === 0 ? 0.00001 : 4);
    if (snapped) velocity.set(0, 0, 0);
    else if (dt > 0)
      velocity.lerp(
        delta.subVectors(now, previous).divideScalar(dt).clampLength(0, 10),
        1 - Math.exp(-dt * 12),
      );
    previous.copy(now);
    last = time;
    const speed = Math.max(lift, pace, clamp(velocity.length() * 0.19));
    const rate = snapped || dt === 0 ? 1 : 1 - Math.exp(-dt * 14);
    for (const [k, { ribbon, length, joints }] of tails.entries()) {
      const side = k === 0 ? -1 : 1;
      joints[0].set(-0.16 + k * 0.065, 0, -0.139 - k * 0.058).applyMatrix4(neck.matrixWorld);
      for (let i = 1; i < count; i++) {
        const u = i / (count - 1),
          node = joints[i],
          parent = joints[i - 1];
        const wave = 7.6 * u - time * 4.29 + 0.48 * speed + k * 2.14;
        // The knot guides the cloth over the shoulder. Farther down the
        // strip, gravity, crosswind and the wake of a step take over.
        axis
          .set(-0.86 + speed * 0.66 + side * 0.12, 0, -0.56 - speed * 0.58)
          .transformDirection(neck.matrixWorld);
        relative
          .set(-0.44 + 0.25 * Math.sin(time * 1.76 + u * 5), 0, 0.23 * Math.cos(wave * 0.81))
          .addScaledVector(velocity, -0.38);
        axis.addScaledVector(relative, 0.19 + u).normalize();
        axis.x += 0.125 * Math.sin(wave * 0.84) + side * 0.08;
        axis.y +=
          mix(0.06 - 0.88 * u, 0.27 - lift * 0.09 - 0.43 * u, speed) +
          0.34 * Math.sin(wave) +
          0.11 * pace * Math.sin(stride * 2 - u * 9) -
          clamp(velocity.y * 0.092, -0.3, 0.3);
        axis.z += 0.149 * Math.cos(wave + side);
        axis.normalize();
        if (!snapped && dt > 0) {
          tangent.subVectors(node, parent).normalize();
          axis.lerp(tangent, (1 - rate) * (0.75 + 0.21 * u)).normalize();
        } else if (!snapped && dt === 0) continue;
        node.copy(parent).addScaledVector(axis, length);
      }
      ribbon.update((i, s) => {
        const u = i / (count - 1);
        tangent.subVectors(joints[Math.min(count - 1, i + 1)], joints[Math.max(0, i - 1)]).normalize();
        across.crossVectors(tangent, up).normalize();
        const roll = 0.53 + 0.56 * Math.sin(7.5 * u - time * 3.25 + k * 1.81);
        across.applyAxisAngle(tangent, roll);
        local
          .copy(joints[i])
          .addScaledVector(across, s * (k ? 0.086 : 0.123) * (1 - 0.44 * u))
          .applyMatrix4(inverse);
        return [local.x, local.y, local.z];
      });
    }
  };
}
