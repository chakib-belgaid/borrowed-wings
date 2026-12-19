import type * as T from "three";
import { group, Sheet, RUSSET, IVORY, INK, foil, stroke, bead } from "./paper";
import { mix, range } from "../simulation/valley";

const rust = 0xcd4207;
const orange = 0xff8313;
export function fox(scene: T.Object3D) {
  const root = group(scene);
  const spine = group(root, 0, 0.7, 0);
  const haunch = group(spine, -0.345, 0.008, 0);
  const tail = group(haunch, -0.08, -0.06, -0.045);
  const ears: T.Group[] = [];
  const legs: T.Group[] = [];
  const face = group(spine, 0.41, 0.285, 0);
  const skin = new Sheet();
  // The white bib runs all the way up to the underside of the snout.
  skin
    .rod([-0.44, -0.06, 0], [0.318, 0.032, 0], 0.255, 0.239, RUSSET, 5, 0.9)
    .rod([0.28, -0.055, 0], [0.37, 0.34, 0], 0.21, 0.259, orange, 5, 0.34)
    .tri([0.67, 0.33, 0.13], [0.196, 0.334, 0.14], [0.38, -0.218, 0.16], IVORY)
    .tri([0.67, 0.33, 0.13], [0.38, -0.218, 0.16], [0.57, -0.035, -0.08], 0xffebcc)
    .tri([0.38, -0.218, 0.16], [0.023, 0.081, 0.289], [0.214, 0.38, 0.16], orange)
    .tri([-0.24, 0.218, 0.2], [0.105, -0.206, 0.148], [0.297, 0.214, 0.182], 0xe75406)
    .tri([-0.49, -0.225, 0.17], [0.105, -0.206, 0.148], [-0.24, 0.218, 0.2], orange)
    .mesh(spine);
  new Sheet()
    .rod([-0.14, -0.11, 0], [0.092, -0.005, 0], 0.19, 0.259, rust, 5)
    .tri([-0.248, -0.211, 0.165], [0.174, -0.218, 0.231], [0.06, 0.2, 0.202], RUSSET)
    .tri([-0.248, -0.211, 0.165], [-0.197, 0.06, 0.154], [0.06, 0.2, 0.202], orange)
    .mesh(haunch);
  const brush = new Sheet();
  brush
    .rod([0.02, 0, 0], [-0.43, 0.43, 0.01], 0.083, 0.295, RUSSET, 5, 0.84)
    .rod([-0.43, 0.43, 0.01], [-0.84, 0.49, 0.038], 0.295, 0.212, orange, 5, -0.4)
    .rod([-0.84, 0.49, 0.038], [-1.28, 0.72, 0.07], 0.218, 0.001, IVORY, 5, 0.73)
    .tri([-0.36, 0.185, 0.21], [-0.839, 0.32, 0.19], [-0.673, 0.666, 0.138], RUSSET)
    .tri([-0.84, 0.307, 0.19], [-0.62, 0.559, 0.259], [-1.28, 0.72, 0.07], IVORY)
    .tri([-0.62, 0.559, 0.259], [-0.75, 0.698, 0.12], [-1.28, 0.72, 0.07], 0xffebcf)
    .mesh(tail);
  const seam = new Sheet();
  stroke(seam, [-0.06, 0.03, 0.096], [-0.46, 0.42, 0.313], 0.008);
  stroke(seam, [-0.46, 0.42, 0.313], [-0.83, 0.5, 0.268], 0.008);
  seam.mesh(tail, foil);
  // High cheek ridges, long narrow muzzle, two dark ear tips.
  const h = new Sheet();
  for (const s of [-1, 1]) {
    const cheek: [number, number, number] = [0.038, 0.017, s * 0.334];
    h.tri([-0.36, 0.042, s * 0.15], [-0.21, 0.375, s * 0.186], cheek, rust)
      .tri([-0.21, 0.375, s * 0.186], [0.11, 0.339, s * 0.161], cheek, orange)
      .tri([0.11, 0.339, s * 0.161], [0.62, 0.146, 0], cheek, RUSSET)
      .tri([0.62, 0.146, 0], [0.18, 0.285, 0], [0.11, 0.339, s * 0.161], orange)
      .tri([-0.36, 0.042, s * 0.15], [-0.075, -0.217, s * 0.197], cheek, RUSSET)
      .tri([0.62, 0.145, 0], [0.211, -0.151, s * 0.182], cheek, IVORY)
      .tri(cheek, [0.211, -0.151, s * 0.182], [-0.075, -0.217, s * 0.197], 0xffe6c6)
      .tri([0.62, 0.146, 0], [0.211, -0.151, s * 0.182], [0.211, -0.151, -s * 0.182], 0xffe4c4);
    const ear = group(face, -0.174, 0.254, s * 0.158);
    const far = s < 0 ? 0.225 : 0;
    ear.position.x += far;
    new Sheet()
      .tri([-0.15, -0.118, 0.015], [0.176, -0.04, 0.02], [-0.132, 0.416, 0.02], RUSSET)
      .tri([-0.149, -0.107, 0.018], [-0.02, 0.024, 0.113], [-0.132, 0.416, 0.021], orange)
      .tri([-0.02, 0.024, 0.113], [0.175, -0.04, 0.02], [-0.132, 0.416, 0.022], rust)
      .tri([-0.14, 0.207, 0.075], [-0.005, 0.183, 0.095], [-0.132, 0.432, 0.03], INK)
      .tri([-0.079, 0.201, 0.085], [0.059, 0.018, 0.078], [0.139, -0.04, 0.044], 0x74250b)
      .mesh(ear);
    ears.push(ear);
    const eye = bead(face, [0.234, 0.169, 0.204 * s], 0.033, 0x231815);
    eye.scale.set(0.74, 1.22, 0.75);
    bead(face, [0.233, 0.18, 0.228 * s], 0.008, 0xffd685, true);
    for (const dir of [-1, 1]) {
      const leg = group(spine, 0.318 * dir, -0.095, s * 0.14);
      new Sheet()
        .rod([0, 0.058, 0], [0.057 * dir, -0.27, 0.011], 0.12, 0.071, dir === 1 ? orange : rust)
        .rod([0.057 * dir, -0.264, 0.011], [0, -0.52, 0], 0.073, 0.043, 0x552518)
        .rod([0, -0.516, 0], [0.112, -0.542, 0], 0.059, 0.035, INK)
        .mesh(leg);
      legs.push(leg);
    }
  }
  h.quad(
    [-0.21, 0.375, 0.186],
    [0.11, 0.339, 0.161],
    [0.11, 0.339, -0.161],
    [-0.21, 0.375, -0.186],
    RUSSET,
  )
    .tri([0.11, 0.339, 0.161], [0.11, 0.339, -0.161], [0.61, 0.145, 0], orange)
    .mesh(face);
  bead(face, [0.6, 0.151, 0], 0.055, INK);
  return {
    root,
    pose(time: number, animal: number, look: number, pace: number, phase: number, sit: number) {
      const open = range(animal, 0.16, 0.79);
      const wag = Math.sin(time * 3.35);
      spine.position.y =
        0.16 +
        0.517 * open -
        0.146 * sit +
        0.018 * Math.sin(time * 2.7) +
        pace * 0.09 * Math.abs(Math.sin(phase));
      spine.rotation.z = 0.29 * sit + 0.11 * (1 - open);
      face.rotation.z = mix(-1.6, look, range(animal, 0.38, 0.91)) - 0.29 * sit + wag * 0.024;
      face.rotation.y = -0.14 + 0.09 * Math.sin(time * 1.72);
      tail.rotation.z = mix(-2.28, 0.03 - sit * 0.44 + 0.054 * wag, range(animal, 0.18, 0.89));
      tail.rotation.y = 0.14 * wag - 0.72 * sit;
      for (const [i, e] of ears.entries()) {
        e.rotation.z = 1.55 * (1 - range(animal, 0.69, 1)) + 0.15 * Math.sin(i + time * 3) ** 11;
        e.rotation.x = i ? 0.27 : -0.17;
      }
      for (const [i, l] of legs.entries()) {
        const key = i === 1 || i === 2 ? 1 : -1;
        l.rotation.z =
          key * 0.51 * Math.sin(phase) * pace +
          (i % 2 ? 0.02 : -0.09) +
          (i < 2 ? 0.13 : -0.13) +
          (1 - open) * 1.45;
        l.scale.y = open * (1 - sit * (i % 2 ? 0.085 : 0.4));
      }
      haunch.rotation.z = sit * 0.07;
      haunch.scale.set(1 + 0.26 * sit, 1 + 0.28 * sit, 1);
      haunch.position.y = -0.095 * sit;
      tail.scale.set(1 + 0.13 * sit, 1.14, 1.1);
      root.rotation.y = -0.19;
      root.scale.set(1.01 * range(animal, 0.06, 0.58), 1.01 * open, 1.01 * range(animal, 0.1, 0.79));
      root.visible = animal > 0.06;
    },
  };
}
