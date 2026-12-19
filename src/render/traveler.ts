import * as T from "three";
import { bead, group, Sheet, IVORY, INK, foil, stroke, type Point } from "./paper";
import { scarfTails } from "./scarf";
import { mix, range, smooth, clamp } from "../simulation/valley";

const silk = 0xffbc17;
const charcoal = 0x39211b;

export function traveler(scene: T.Object3D) {
  const root = group(scene),
    body = group(root, 0, 0.03, 0);
  const coat = group(body, 0, 0.38);
  const c = new Sheet();
  c.rod([0, 0.02, 0], [0, 0.91, 0], 0.46, 0.22, IVORY, 7, -0.42);
  c.tri([-0.195, 0.92, 0.16], [-0.51, 0.055, 0.18], [0.16, -0.035, 0.39], 0xe8c5a5);
  c.tri([0.21, 0.83, 0.14], [0.42, 0.015, 0.27], [-0.16, -0.05, 0.44], IVORY);
  c.tri([0.21, 0.83, 0.15], [-0.03, 0.73, 0.32], [-0.16, -0.05, 0.445], 0xe6c6ab);
  c.tri([-0.21, 0.79, 0.18], [-0.03, 0.73, 0.33], [-0.16, -0.05, 0.447], 0xffefda);
  c.tri([-0.19, 0.76, 0.21], [-0.5, 0.04, 0.285], [-0.16, -0.05, 0.45], IVORY);
  c.mesh(coat);
  const trim = new Sheet();
  stroke(trim, [-0.14, -0.024, 0.46], [0.383, 0.026, 0.29], 0.009, 0xecae42, 1);
  stroke(trim, [-0.46, 0.053, 0.3], [-0.17, -0.02, 0.46], 0.009, 0xecae42, 1);
  trim.mesh(coat, foil);
  const head = group(body, 0, 1.58, 0);
  // Recessed mask inside a pointed, folded hood. The rim and its lining
  // are separate triangles so the near edge catches the sun when turning.
  const h = new Sheet();
  const rim: Point[] = [
    [0, 0.29, 0.43],
    [0.37, 0.11, 0.34],
    [0.32, -0.17, 0.35],
    [0.14, -0.36, 0.27],
    [-0.15, -0.36, 0.27],
    [-0.33, -0.16, 0.35],
    [-0.38, 0.13, 0.34],
  ];
  const outer: Point[] = [
    [0.025, 0.66, -0.08],
    [0.5, 0.11, -0.025],
    [0.455, -0.24, -0.09],
    [0.26, -0.39, 0.025],
    [-0.27, -0.39, 0.025],
    [-0.485, -0.19, -0.03],
    [-0.48, 0.105, -0.05],
  ];
  const back: Point = [-0.08, 0.02, -0.52];
  for (let i = 0; i < rim.length; i++) {
    const j = (i + 1) % rim.length;
    h.tri(outer[i], rim[i], rim[j], IVORY);
    h.tri(outer[i], outer[j], rim[j], i === 0 || i === 6 ? 0xfff0d7 : 0xd9b995);
    h.tri(back, outer[i], outer[j], IVORY);
    h.tri([0, -0.045, 0.39], rim[i], rim[j], 0x221918);
  }
  h.tri([0.025, 0.66, -0.08], [0, 0.29, 0.44], [-0.475, 0.11, -0.04], IVORY);
  h.tri([0.025, 0.66, -0.08], [0, 0.29, 0.44], [0.495, 0.11, -0.02], 0xffead4);
  h.tri([-0.48, 0.105, -0.04], [-0.385, 0.145, 0.36], [0, 0.295, 0.46], IVORY);
  h.tri([0.5, 0.11, -0.025], [0.374, 0.116, 0.36], [0, 0.295, 0.46], 0xffe6d3);
  h.mesh(head);
  const eyes = [-1, 1].map((s) => bead(head, [s * 0.145, -0.053, 0.397], 0.039, 0xfff4ce, true));
  const scarf = group(body, 0, 1.22, 0);
  new Sheet()
    .rod([0, -0.105, 0], [0, 0.065, 0], 0.252, 0.328, silk, 8, -0.52)
    .tri([-0.32, 0.045, 0.145], [0.275, -0.046, 0.2], [0.042, -0.235, 0.29], 0xef8c00)
    .tri([-0.32, 0.045, 0.15], [0.22, 0.075, 0.27], [0.042, -0.235, 0.3], silk)
    .tri([0.28, 0.05, 0.16], [0.159, -0.13, 0.37], [-0.18, -0.087, 0.31], 0xffcf32)
    .mesh(scarf);
  const tails = scarfTails(scarf, silk);
  const shinLength = 0.289;
  const sides = [-1, 1].map((s) => {
    const leg = group(body, s * 0.16, 0.6);
    const knee = group(leg, 0, -shinLength);
    const shoe = group(knee, 0, -shinLength);
    shoe.name = s < 0 ? "left shoe" : "right shoe";
    new Sheet().rod([0, 0.021, 0], [0, -shinLength - 0.028, 0], 0.109, 0.087, charcoal).mesh(leg);
    new Sheet()
      .rod([0, 0.039, 0], [0, -shinLength, 0], 0.091, 0.066, 0x542a1c)
      .rod([0, -0.17, 0], [0, -0.213, 0], 0.083, 0.081, 0xc58237)
      .mesh(knee);
    new Sheet().rod([0, 0.012, -0.056], [0, -0.018, 0.183], 0.089, 0.061, INK, 5, 0.64).mesh(shoe);
    const arm = group(body, s * 0.239, 1.095);
    const elbow = group(arm, 0, -0.304);
    new Sheet().rod([0, 0.05, 0], [0, -0.34, 0], 0.14, 0.122, IVORY, 5, 0.79).mesh(arm);
    new Sheet()
      .rod([0, 0.046, 0], [0, -0.15, 0], 0.126, 0.104, 0xffe7ca, 5)
      .rod([0, -0.137, 0], [0, -0.27, 0.022], 0.092, 0.075, charcoal)
      .mesh(elbow);
    return { s, leg, knee, shoe, arm, elbow };
  });
  return {
    root,
    pin: () => scarf.localToWorld(new T.Vector3(-0.2, -0.13, 0.321)),
    body,
    hands: () => sides.map(({ elbow }) => elbow.localToWorld(new T.Vector3(0, -0.237, 0.022))),
    pose(time: number, flying: number, turn: number, focus: number, joy: number, pace = 0, stride = 0) {
      const breathe = Math.sin(time * 2.15),
        lift = range(flying, 0.22, 0.85);
      const walk = pace * (1 - lift);
      const sway = walk * Math.sin(stride),
        swing = walk * Math.cos(stride);
      body.rotation.y = turn;
      body.rotation.z = lift * (0.17 + Math.sin(time * 2.5) * 0.043);
      const bounce = walk * (0.083 * Math.sin(stride) ** 2 - 0.032);
      body.position.set(
        0.047 * sway * Math.cos(turn),
        -0.048 + 0.006 * breathe + 0.055 * lift + bounce,
        -0.047 * sway * Math.sin(turn),
      );
      head.rotation.z = -Math.sin(turn) * 0.096 + Math.sin(time * 1.6) * 0.04 - 0.046 * sway;
      head.rotation.y = -0.088 * swing;
      head.rotation.x = focus * 0.28 - 0.17 - lift * 0.06 + 0.024 * breathe - joy * 0.14 + 0.049 * walk;
      head.position.set(0, 1.58 + 0.015 * breathe - bounce * 0.23, 0.109 * walk);
      coat.rotation.x = -lift * 0.22 + 0.103 * walk + 0.039 * walk * Math.sin(2 * stride - 0.65);
      coat.scale.y = 1 - 0.11 * walk;
      coat.position.y = 0.38 + 0.089 * walk;
      coat.rotation.y = -0.18 * swing;
      coat.rotation.z = -0.079 * sway;
      scarf.position.z = 0.078 * walk;
      const blink = (time + 0.31) % 4.62;
      for (const eye of eyes) eye.scale.y = 0.99 - 0.95 * Math.exp(-(((blink - 1.42) * 23) ** 2));
      for (const { s, arm, leg, elbow, shoe, knee } of sides) {
        // Phase zero is heel strike. Through stance the foot travels back
        // by the ground distance. On the return stroke it clears the floor.
        const phase = (stride / Math.PI + (s === 1 ? 1 : 0)) % 2;
        const air = Math.max(0, phase - 1);
        const z = walk * 0.385 * (phase < 1 ? 1 - 2 * phase : 2 * smooth(air) - 1);
        const clearance = walk * 0.19 * Math.sin(Math.PI * air) ** 2;
        const drop = 0.6 + body.position.y - 0.081 - clearance;
        const bend = Math.acos(clamp(Math.hypot(z, drop) / (2 * shinLength)));
        leg.rotation.x = mix(
          -Math.atan2(z, drop) - bend,
          0.2 + s * 0.32 + 0.11 * Math.sin(time * 2),
          lift,
        );
        leg.rotation.z = s * (0.084 + lift * 0.13);
        knee.rotation.x = mix(bend * 2, 0.47 - s * 0.19, lift);
        shoe.rotation.x =
          -(leg.rotation.x + knee.rotation.x) * (1 - lift) + 0.36 * walk * Math.sin(Math.PI * 2 * air);
        arm.position.z = s * 0.078 * swing + 0.069 * walk;
        arm.rotation.z = s * mix(0.4 + 0.08 * breathe + 0.11 * focus - 0.136 * walk, 2.38, lift);
        arm.rotation.x = mix(-0.27 * focus - 0.21, 0.155, walk) - 0.94 * s * swing;
        elbow.rotation.x = -(0.13 + 0.46 * walk + 0.11 * joy) * (1 - lift);
      }
      tails(time, lift, walk, stride);
    },
  };
}
