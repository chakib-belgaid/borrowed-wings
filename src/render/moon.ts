import * as T from "three";
import { group, Sheet, foil, TAU, type Point, paper } from "./paper";
import { type Towers, hub, rise, perch } from "../simulation/spreads";
import { ring, drum, halo, gold, pine, slab, gate } from "./popups";
import { range } from "../simulation/terrain";

const moon = 0x94f8fe;
function crescent(sheet: Sheet, x: number, y: number, z: number, r: number) {
  const pt = (a: number, k: number): Point => [
    x + r * (Math.cos(a) * (1 - k * 0.53) + k * 0.32),
    y + r * Math.sin(a),
    z,
  ];
  for (let i = 0; i < 32; i++) {
    const a = 1.13 + (4.02 * i) / 32,
      b = a + 4.02 / 32;
    sheet.quad(pt(a, 0), pt(b, 0), pt(b, 1), pt(a, 1), moon);
  }
}
function lantern(parent: T.Group, x: number, y: number, z: number) {
  const glyph = new Sheet(),
    posts = new Sheet(),
    trim = new Sheet();
  posts.rod([x, y - 1.6, z], [x, y + 1, z], 0.135, 0.084, pine);
  for (let i = 0; i < 24; i++) {
    const point = (k: number, r: number, d = 0): Point => [
      x + r * Math.cos((TAU * k) / 24),
      y + 1.91 + r * Math.sin((TAU * k) / 24),
      z + d,
    ];
    posts.tri(point(0, 0), point(i, 1.37), point(i + 1, 1.37), i % 2 ? 0x154267 : 0x1e526e);
    trim.quad(point(i, 1.38), point(i + 1, 1.38), point(i + 1, 1.23, 0.035), point(i, 1.23, 0.035), gold);
  }
  crescent(glyph, x + 0.14, y + 1.89, z + 0.073, 1.02);
  glyph.tri(
    [x + 0.43, y + 2.01, z + 0.08],
    [x + 0.75, y + 2.01, z + 0.08],
    [x + 0.58, y + 2.46, z + 0.08],
    moon,
  );
  const dial = group(parent, x, y + 0.68, z);
  dial.rotation.x = -0.63;
  const plates = group(dial, -x, -y - 0.68, -z);
  posts.mesh(plates);
  trim.mesh(plates, foil);
  glyph.mesh(plates, new T.MeshBasicMaterial({ color: moon, side: T.DoubleSide }));
}

// The paired moons mark a physical brake and a reference bearing. The
// rotating parapet has one opening. Its gold feet must meet the top step.
export function windLock(parent: T.Group) {
  const plinth = new Sheet(0.38),
    rim = new Sheet();
  drum(plinth, rim, hub, rise, perch, 3.98, 7.23, 0x236f88);
  lantern(parent, hub, rise, perch - 2.84);
  lantern(parent, 20, rise, -7.12);
  for (const s of [-1, 1]) {
    plinth.rod([20 + s * 0.79, -1, -6.69], [20 + s * 0.79, rise, -6.69], 0.36, 0.24, pine);
    rim.rod([hub + s * 3.39, rise, perch], [hub + s * 3.39, rise + 1.38, perch], 0.133, 0.036, gold);
  }
  slab(plinth, 20, rise, -6.68, 2.4, 0.51, 1.65, pine);
  plinth.mesh(parent);
  rim.mesh(parent, foil);
  const pedal = group(parent, hub, rise, perch);
  const plate = new Sheet(),
    mark = new Sheet();
  plate.rod([0, 0.034, 0], [0, 0.32, 0], 2.65, 2.48, 0x1d708d, 24, 0);
  halo(mark, 0, 0.346, 0, 2.52, 0.144, moon);
  halo(mark, 0, 0.349, 0, 2.23, 0.045, moon, 24, 0.24);
  mark.rod([0, 0.33, 0.41], [0, 0.365, 0.41], 0.86, 0.79, moon, 7);
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.711,
      z = -1.24 + 0.275 * x * x * 2;
    mark.rod([x, 0.32, z], [x, 0.38, z], 0.323, 0.309, moon, 7);
  }
  plate.mesh(pedal);
  const signal = new T.MeshBasicMaterial({ color: moon, side: T.DoubleSide });
  mark.mesh(pedal, signal);
  const rotor = group(parent, 20, rise, 0);
  const panels = new Sheet(0.66),
    gild = new Sheet(),
    arrow = new Sheet();
  const point = (a: number, h: number, r = 5.81) => ring(0, h, 0, r, a);
  // Seven raised fans protect the rim. Only the eighth sector drops
  // flush to let the edge of the paper bridge rest on the tower.
  for (let i = -3; i <= 3; i++) {
    const theta = (i * TAU) / 8;
    for (let j = 0; j < 8; j++) {
      const lo = theta + ((j - 4) * TAU) / 64,
        hi = lo + TAU / 64;
      const top = (j: number) => 1.02 + 0.46 * Math.cos(((j - 4) * Math.PI) / 8);
      const a = point(lo, top(j), 5.88),
        b = point(hi, top(j + 1), 5.88);
      const p = point(lo, 0.05, 5.46),
        q = point(hi, 0.05, 5.46);
      panels.quad(p, q, b, a, j % 2 ? 0x25445f : 0x166685);
      panels.quad(a, b, point(hi, -0.37, 6.17), point(lo, -0.37, 6.17), j % 2 ? 0x28455d : 0x206283);
      gild.rod(a, b, 0.083, 0.086, gold, 4);
      if (j === 0) gild.rod(p, a, 0.088, 0.058, gold, 4);
      if (j === 3 || j === 4) gild.tri(point(theta, 0.42, 5.75), a, b, 0xfd9321);
    }
  }
  for (const s of [-1, 1]) {
    const z = s * 1.72;
    panels.rod([-5.62, -0.21, z], [-5.62, 1.75, z], 0.16, 0.116, 0x8e3617);
    gild.rod([-5.62, 1.73, z], [-5.62, 2.26, z], 0.221, 0.013, gold, 6);
    arrow.rod([-3.37, 0.11, s * 1.18], [-5.37, 0.11, 0], 0.172, 0.163, moon, 5);
    arrow.rod([-5.87, 0.09, z], [-3.13, 0.09, z], 0.078, 0.066, moon);
  }
  slab(panels, -4.66, 0.063, 0, 3.12, 0.14, 3.64, 0x143457);
  const fold = gate(rotor, 1.76, 0, 0, 1.16);
  panels.mesh(rotor);
  gild.mesh(rotor, foil);
  const target = new T.MeshBasicMaterial({ color: moon, side: T.DoubleSide });
  arrow.mesh(rotor, target);
  const lock = group(parent, hub, 0, 0);
  const lights = new Sheet();
  for (let i = 0; i < 20; i++) {
    const mid = ring(0, 0.168, 0, 5.24, (i * TAU) / 20);
    const a = ring(0, 0.88, 0, 5.17, ((i + 0.27) * TAU) / 20);
    const b = ring(0, 0.168, 0, 5.24, ((i + 0.54) * TAU) / 20);
    lights.tri(mid, a, b, moon);
  }
  const gleam = paper.clone();
  gleam.emissive.set(0x4bddff);
  lights.mesh(lock, gleam);
  return (g: Towers, unfold = 1) => {
    fold(unfold);
    const held = range(g.brake, 0.88, 1);
    pedal.position.y = rise - 0.295 * held;
    signal.color.set(held > 0.87 ? 0xffdf7c : moon);
    lock.visible = held > 0;
    lock.scale.y = held;
    rotor.rotation.y = -g.socket;
    target.color.set(g.gateHome ? 0xffb52c : moon);
  };
}
