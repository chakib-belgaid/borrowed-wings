import { test, expect } from "bun:test";
import { Book, Garden, Towers, flowers, hub, rise } from "./spreads";
import type { Steering } from "./valley";

function run(g: Book | Garden | Towers, n: number, x = 0, z = 0) {
  const steer: Steering = { x, z, y: 0 };
  for (let i = 0; i < Math.round(n * 120); i++) g.step(1 / 120, steer);
}
function toIvory(g: Garden) {
  run(g, 12 / 6.65, 0, -1);
  run(g, 5, 1);
  expect(g.near).toBe(2);
  g.action();
  run(g, 1.4);
  g.action();
  run(g, 4.5);
}
test("a raft docks at the wrong lotus and can be rescued by draining its dam", () => {
  const g = new Garden();
  g.action();
  expect(g.dock).toBe(-1);
  run(g, 1.4, 1);
  expect(g.near).toBe(0);
  g.action();
  run(g, 1.5);
  expect(g.form).toBe("raft");
  g.action();
  run(g, 4.5);
  expect(g.form).toBe("dam");
  expect(g.level).toBeGreaterThan(4);
  run(g, 9, 1);
  expect(g.x).toBeLessThan(flowers[0].x + 3.7);
  expect(g.solved).toBeFalse();
  g.action(true);
  run(g, 4.5);
  expect(g.level).toBe(0);
  g.action(true);
  run(g, 1.5);
  expect(g.dock).toBe(-1);
  expect(g.form).toBe("raft");
  toIvory(g);
  run(g, 2.7, 1);
  expect(g.solved).toBeTrue();
});
test("the upper landing is accessible only when afloat on the correct flower", () => {
  const g = new Garden();
  toIvory(g);
  expect(g.level).toBe(4.65);
  expect(g.solved).toBeFalse();
  run(g, 2.4, 1);
  expect(g.solved).toBeTrue();
  g.action(true);
  run(g, 4);
  expect(g.dam).toBe(1);
  run(g, 2.1, -1);
  expect(g.onPad).toBe(true);
  g.action();
  run(g, 1);
  g.action();
  run(g, 1.3);
  expect(g.level).toBe(4.65);
});
function drive(g: Towers, steps: number) {
  for (let i = 0; i < Math.abs(steps); i++) {
    g.drive(steps > 0 ? 1 : -1);
    run(g, 0.56);
  }
}
function power(g: Towers) {
  g.action();
  run(g, 1);
}
test("all eight unbraked positions miss, including the straight stair", () => {
  const g = new Towers();
  power(g);
  for (let i = 0; i < 8; i++) {
    drive(g, 1);
    expect(g.matched).toBeFalse();
    expect(g.allowed(11, 0)).toBeFalse();
    if (g.stairHome) {
      expect(g.gateHome).toBeFalse();
      g.action();
      run(g, 1);
      run(g, 4, 1);
      expect(g.atLip).toBeTrue();
      g.action();
      run(g, 2, 1);
      expect(g.bridge).toBe(0);
      expect(g.x).toBeLessThan(8.1);
      run(g, 3.44, -1);
      power(g);
      expect(g.ready).toBeTrue();
    }
  }
  expect(g.solved).toBeFalse();
});
test("the brake is out of reach until the stairs meet the moon and the fox can turn back", () => {
  const g = new Towers();
  power(g);
  g.callFox();
  expect(g.runDir).toBe(0);
  drive(g, 1);
  expect(g.moon).toBeTrue();
  g.callFox();
  run(g, 1.76);
  expect(g.foxHeight).toBeGreaterThan(2);
  const old = g.angle;
  drive(g, -1);
  expect(g.angle).toBe(old);
  g.callFox();
  run(g, 3);
  expect(g.brake).toBe(0);
  expect(g.atHub).toBeTrue();
  g.callFox();
  run(g, 3.2);
  expect(g.brake).toBe(1);
  expect(g.foxHeight).toBe(rise);
  drive(g, -2);
  expect(g.angle).toBe(old);
  expect(g.form).toBe("pinwheel");
  g.action(true);
  run(g, 3.25);
  expect(g.atHub).toBeTrue();
  expect(g.matched).toBeFalse();
  expect(g.wheel).toBe(1);
  expect(g.brake).toBe(0);
});
test("pre-align the far ring, release the fox and reclaim the sheet for the last span", () => {
  const g = new Towers();
  power(g);
  drive(g, 1);
  g.callFox();
  run(g, 3.1);
  drive(g, 4);
  drive(g, -1);
  expect(g.moon).toBeTrue();
  expect(g.gateHome).toBeFalse();
  g.callFox();
  run(g, 3.1);
  drive(g, 2);
  expect(g.matched).toBeTrue();
  expect(g.aligned).toBeFalse();
  g.action();
  run(g, 1);
  expect(g.aligned).toBeTrue();
  expect(g.form).toBe("sheet");
  run(g, 0.1, 0, -1);
  run(g, 4, 1);
  expect(g.height).toBe(rise);
  expect(g.x).toBeLessThan(8.1);
  g.action();
  run(g, 0.6);
  g.action(true);
  run(g, 1);
  expect(g.form).toBe("sheet");
  g.action();
  run(g, 2);
  expect(g.form).toBe("bridge");
  expect(g.wheel).toBe(0);
  run(g, 0.7, 1);
  g.action(true);
  run(g, 2);
  expect(g.bridge).toBe(1);
  run(g, 2.6, 1);
  expect(g.solved).toBeTrue();
  expect(g.foxX).toBeGreaterThan(14);
  run(g, 3.8, -1);
  expect(g.x).toBeLessThan(8.1);
});
test("the player can walk to the brake and back but cannot push it from the hub", () => {
  const g = new Towers();
  power(g);
  drive(g, 1);
  run(g, 2, 1);
  expect(g.x).toBe(hub);
  g.action();
  run(g, 1);
  run(g, 4.35, 0, -1);
  expect(g.z).toBeLessThan(-17);
  expect(g.height).toBe(rise);
  g.action();
  run(g, 2);
  expect(g.wheel).toBe(0);
  expect(g.bridge).toBe(0);
  expect(g.solved).toBeFalse();
  run(g, 4.32, 0, 1);
  expect(g.atHub).toBeTrue();
});
test("an unsolved spread cannot turn forward and returning resumes the previous puzzle", () => {
  const b = new Book();
  expect(b.turn(1)).toBeFalse();
  expect(b.turn(-1)).toBeFalse();
  b.open();
  run(b, 2.2);
  b.toggle();
  run(b, 4.6);
  const a = b.pages[0];
  a.action();
  run(b, 2);
  a.action();
  run(b, 3);
  run(b, 1.44, 1);
  run(b, 0.7);
  a.action();
  run(b, 3);
  a.action();
  run(b, 7);
  expect(b.solved).toBeTrue();
  expect(b.turn(1)).toBeTrue();
  run(b, 4.8, 1);
  expect(b.curl).toBeGreaterThan(0);
  expect(b.pop).toBeLessThan(0.1);
  expect(b.turn(1)).toBeFalse();
  run(b, 6.1);
  expect(b.index).toBe(1);
  expect(b.current.x).toBe(-18);
  expect(b.turn(1)).toBeFalse();
  b.turn(-1);
  run(b, 11);
  expect(b.index).toBe(0);
  expect(b.solved).toBeTrue();
  expect(b.pages[0].bridge).toBe(1);
});

test("the two printed halves trade places only under the turning leaf", () => {
  const b = new Book();
  expect(b.pop).toBe(0);
  b.completed = 2;
  b.open();
  run(b, 2.2);
  for (const direction of [1, 1, -1, -1] as const) {
    const source = b.index;
    const dest = source + direction;
    expect(b.turn(direction)).toBeTrue();
    for (let i = 0; i < 800; i++) {
      b.step(1 / 120);
      if (!b.turnDir) break;
      if (b.curl === 0) expect(b.sheets).toEqual([source, source]);
      else if (b.curl === 1) expect(b.sheets).toEqual([dest, dest]);
      else {
        expect(b.pop).toBe(0);
        expect(b.sheets).toEqual([Math.min(source, dest), Math.max(source, dest)]);
      }
    }
    run(b, 4.6);
    expect(b.pop).toBe(0);
    expect(b.browsing).toBeTrue();
    expect(b.current.time).toBe(0);
    expect(b.index).toBe(dest);
  }
});

test("the raft and both passengers follow travel through a turn, then hold their bearing", () => {
  const g = new Garden();
  for (const [x, z] of [
    [0, -1],
    [-1, 0],
    [0, 1],
    [1, 0],
    [1, -1],
  ]) {
    run(g, 0.68, x, z);
    run(g, 0.23);
    const yaw = Math.atan2(x, z);
    expect(Math.cos(g.raft.heading - yaw)).toBeGreaterThan(0.999);
    expect(Math.cos(g.foxHeading + Math.PI / 2 - yaw)).toBeGreaterThan(0.999);
    const { x: tx, z: tz } = g.rider;
    expect(g.foxX - tx).toBeCloseTo(1.58 * Math.sin(g.raft.heading), 3);
    expect(g.foxZ - tz).toBeCloseTo(1.58 * Math.cos(g.raft.heading), 3);
  }
  run(g, 2);
  expect(g.wake).toBeLessThan(0.001);
  expect(Math.cos(g.raft.heading - (3 * Math.PI) / 4)).toBeGreaterThan(0.999);
});
test("part-way mooring reverses onto the original deck and bearing", () => {
  const g = new Garden();
  run(g, 1, 1);
  const old = g.raft;
  g.action();
  run(g, 0.62);
  expect(Math.abs(Math.cos(old.heading - g.raft.heading))).toBeLessThan(0.001);
  g.action(true);
  run(g, 0.75);
  expect(g.stage).toBe("sail");
  expect(g.raft.x).toBeCloseTo(old.x);
  expect(g.raft.z).toBeCloseTo(old.z);
  expect(g.raft.heading).toBeCloseTo(old.heading);
  run(g, 0.52, 0, -1);
  expect(Math.cos(g.raft.heading - Math.PI)).toBeGreaterThan(0.999);
});

test("closed cover, permanent page access, and a reversible ending", () => {
  for (const n of [-1, 0.3, 4, NaN]) expect(new Book(n).completed).toBe(0);
  const b = new Book(2);
  expect(b.closed).toBeTrue();
  expect(b.turn(1)).toBeFalse();
  b.open();
  run(b, 1);
  expect(b.locked).toBeTrue();
  expect(b.cover).toBeGreaterThan(0);
  expect(b.turn(1)).toBeFalse();
  run(b, 1.3);
  for (let n = 0; n < 2; n++) {
    expect(b.solved).toBeFalse();
    expect(b.turn(1)).toBeTrue();
    run(b, 11);
  }
  expect(b.turn(1)).toBeFalse();
  expect(b.browsing).toBeTrue();
  b.toggle();
  run(b, 4.6);
  b.pages[2].wonAt = b.pages[2].time;
  run(b, 8.6);
  expect(b.completed).toBe(3);
  expect(b.atEnd).toBeTrue();
  expect(b.turn(-1)).toBeTrue();
  run(b, 2.2);
  expect(b.browsing).toBeTrue();
  for (const d of [-1, -1, 1, 1] as const) {
    expect(b.turn(d)).toBeTrue();
    run(b, 1.7);
    expect(b.browsing).toBeTrue();
  }
  expect(b.index).toBe(2);
  expect(b.turn(1)).toBeTrue();
  run(b, 2.2);
  b.reopen(false);
  run(b, 8);
  expect(b.locked).toBeFalse();
  expect(b.ending).toBeFalse();
  expect(b.turn(1)).toBeTrue();
  run(b, 6);
  expect(b.atEnd).toBeTrue();
});

test("page browsing stops at the first unread spread without starting a puzzle", () => {
  for (const n of [0, 1, 2, 3]) {
    const b = new Book(n);
    b.open();
    run(b, 2.25);
    for (let i = 0; i < Math.min(n, 2); i++) {
      expect(b.turn(1)).toBeTrue();
      run(b, 2);
      expect(b.browsing).toBeTrue();
      expect(b.index).toBe(i + 1);
    }
    if (n < 3) expect(b.turn(1)).toBeFalse();
    run(b, 6, 1);
    expect(b.browsing).toBeTrue();
    for (const page of b.pages) expect(page.time).toBe(0);
    b.toggle();
    run(b, 5);
    expect(b.locked).toBeFalse();
    expect(b.current.time).toBeGreaterThan(0);
  }
});

test("the red barrier cuts off the waterfall before the garden fills, even on a partial reversal", () => {
  const g = new Garden();
  run(g, 1.35, 1);
  g.action();
  run(g, 1.5);
  g.action();
  run(g, 2.1);
  expect(g.barrier).toBe(1);
  expect(g.outflow).toBeGreaterThan(0);
  expect(g.outflow).toBeLessThan(1);
  const partial = g.outflow;
  expect(g.level).toBe(0);
  run(g, 0.8);
  expect(g.outflow).toBe(0);
  expect(g.level).toBeGreaterThan(0);
  g.action(true);
  run(g, 0.8);
  expect(g.outflow).toBeCloseTo(partial);
  run(g, 2.3);
  expect(g.level).toBe(0);
  expect(g.outflow).toBe(1);
  expect(g.form).toBe("raft");
});
