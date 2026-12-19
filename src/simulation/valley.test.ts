import { test, expect } from "bun:test";
import { Valley, NEAR, FAR, WEST, FOX, SPAN } from "./valley";
function tick(g: Valley, n = 3, x = 0, y = 0) {
  for (let i = 0; i < 60 * n; i++) g.step(1 / 60, { x, y });
}
function act(g: Valley, back = false) {
  g.action(back);
  tick(g);
}
function steer(g: Valley, x: number) {
  for (let i = 0; i < 400; i++) g.step(1 / 60, { x: 0, y: 0, target: { x, y: 2 } });
}
function glider() {
  const g = new Valley();
  act(g);
  act(g);
  return g;
}
test("a crease can rest, reverse, and unfold the exact same fox", () => {
  const g = new Valley();
  g.action();
  tick(g, 0.75);
  g.stop();
  const hold = g.fold;
  tick(g);
  expect(g.fold).toBe(hold);
  expect(hold).toBeCloseTo(0.48, 2);
  act(g, true);
  expect(g.animal).toBe(0);
  act(g);
  expect(g.animal).toBe(1);
  act(g, true);
  expect(g.stage).toBe("leaf");
  expect(g.fold).toBe(0);
});
test("flight responds on both axes, cannot land in water, can return west", () => {
  const g = glider();
  tick(g, 0.81, 1, 1);
  expect(g.x).toBeGreaterThan(-2);
  expect(g.height).toBeGreaterThan(2);
  act(g);
  expect(g.stage).toBe("flight");
  steer(g, WEST);
  tick(g, 2, 0, -1);
  expect(g.height).toBe(0.48);
  act(g);
  expect(g.anchor).toBe(WEST);
  expect(g.stage).toBe("maple");
});
test("an off-center reflection falls short, then the player can recover", () => {
  const g = glider();
  steer(g, FAR);
  act(g);
  expect(g.aligned).toBe(false);
  expect(g.anchor - SPAN).toBeGreaterThan(FOX);
  act(g);
  expect(g.walk).toBe(0);
  expect(g.bridge).toBe(0);
  act(g, true);
  steer(g, NEAR);
  act(g);
  expect(g.anchor - SPAN).toBeCloseTo(FOX);
  act(g);
  expect(g.walk).toBeGreaterThan(0);
  tick(g, 5);
  expect(g.stage).toBe("home");
  expect(g.walk).toBe(1);
  act(g);
  expect(g.bridge).toBe(0);
  expect(g.animal).toBe(1);
});
test("lowering the bridge waits for the fox to backtrack", () => {
  const g = glider();
  steer(g, NEAR);
  act(g);
  act(g);
  g.action(true);
  tick(g, 0.2);
  expect(g.bridge).toBe(1);
  tick(g);
  expect(g.walk).toBe(0);
  expect(g.bridge).toBe(0);
  act(g);
  tick(g, 6);
  expect(g.stage).toBe("home");
});
test("only the bridge can deliver the fox and there is only one red form", () => {
  const g = glider();
  expect(g.form).toBe("wings");
  expect("tuck" in g).toBeFalse();
  steer(g, NEAR);
  act(g);
  expect(g.form).toBe("maple");
  tick(g, 10);
  expect(g.stage).toBe("water");
  expect(g.foxX).toBeLessThan(0);
  act(g);
  expect(g.form).toBe("bridge");
  expect(g.wings).toBe(0);
  tick(g, 6);
  expect(g.stage).toBe("home");
  act(g);
  expect(g.form).toBe("maple");
});
test("direct manipulation can reverse a partial fold without jumping the clock", () => {
  const g = new Valley();
  g.scrub(0.69);
  g.scrub(-0.35);
  expect(g.fold).toBeCloseTo(0.34);
  expect(g.time).toBe(0);
  g.scrub(0.7);
  expect(g.stage).toBe("maple");
  g.scrub(1);
  expect(g.stage).toBe("flight");
});

test("walk a bank, run along the rim and return before borrowing the maple", () => {
  const g = new Valley();
  act(g);
  for (let i = 0; i < 100; i++) g.step(1 / 60, { x: 0, z: -1, y: 0 });
  expect(g.z).toBeLessThan(-2);
  g.action();
  expect(g.direction).toBe(0);
  tick(g, 3, 1);
  expect(g.x).toBeLessThan(0);
  expect(g.height).toBeGreaterThanOrEqual(-0.1);
});
test("skim the water, fly upriver, turn back and plant away from the original crossing", () => {
  const g = glider();
  steer(g, 0);
  tick(g, 2, 0, -1);
  expect(g.height).toBeLessThan(0);
  for (let i = 0; i < 300; i++) g.step(1 / 60, { x: 0, y: 0, z: -1 });
  expect(g.z).toBeLessThan(-24);
  for (let i = 0; i < 495; i++) g.step(1 / 60, { x: 0, y: 0, target: { x: 6.25, y: 2, z: 5.1 } });
  expect(g.z).toBeCloseTo(5.1);
  expect(g.site).not.toBeNull();
  act(g);
  expect(g.stage).toBe("water");
  expect(g.aligned).toBeFalse();
  expect(g.anchorZ).toBeCloseTo(5.1);
  act(g, true);
  expect(g.stage).toBe("flight");
});
test("the completed bridge carries both friends on foot and resists folding underneath them", () => {
  const g = glider();
  steer(g, NEAR);
  act(g);
  act(g);
  tick(g, 5);
  tick(g, 1.18, -1);
  expect(Math.abs(g.x)).toBeLessThan(0.8);
  expect(g.height).toBeGreaterThan(0.31);
  g.action();
  expect(g.direction).toBe(0);
  tick(g, 1.35, -1);
  tick(g, 2);
  expect(g.x).toBeLessThan(-3);
  expect(g.foxX).toBeLessThan(-2.8);
  tick(g, 2.84, 1);
  tick(g, 2);
  expect(g.x).toBeGreaterThan(3.2);
  expect(g.foxX).toBeGreaterThan(2.86);
});
