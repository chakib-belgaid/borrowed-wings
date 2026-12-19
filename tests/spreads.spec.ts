import { test, expect } from "@playwright/test";
test.use({ viewport: { width: 1440, height: 810 }, launchOptions: { channel: "chrome" } });
test("Review the pop-up spreads and folds", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (e) => {
    if (e.type() === "error") errors.push(e.text());
  });
  await page.goto("http://127.0.0.1:5187/?studio");
  await page.waitForFunction(() => window.spread);
  const review = async (
    name: string,
    index: number,
    props: Record<string, number> = {},
    pull = 0,
    turn = 0,
    camera?: number[],
  ) => {
    await page.evaluate(
      ({ index, props, pull, turn, camera }) => window.spread(index, props, pull, turn, camera),
      { index, props, pull, turn, camera },
    );
    await page.screenshot({ path: `test-results/${name}.jpg`, quality: 94, type: "jpeg" });
  };
  for (let n = 0; n < 3; n++)
    for (const r of [0.8, 0.68, 0.59, 0.51, 0.44, 0.37, 0.31, 0.25, 0.16])
      await review(`fold${n}-${Math.round(r * 100)}`, n, {}, r);
  for (const [i, beat] of [1.73, 3.14, 4.52, 6.1].entries()) {
    await page.evaluate(
      (beat) => window.preview({ stage: "flight", beat, x: 0, height: 1.55, time: 12, heading: 1.55 }),
      beat,
    );
    await page.screenshot({ path: `test-results/beat${i}.jpg`, quality: 95, type: "jpeg" });
  }
  await review("lamp", 2, {
    x: 19.8,
    z: 0,
    foxX: 18.37,
    foxZ: 0,
    height: 5,
    foxHeight: 5,
    angle: 0,
    socket: 0,
    bridge: 1,
    wonAt: 1,
    time: 3,
  });
  await review("valley", 0, {}, 1);
  await review("turn", 0, {}, 1, 0.38);
  await review("turn2", 1, {}, 1, 0.61);
  await review("return", 1, {}, 1, -0.38);
  await review("ink", 0, {}, 0.916);
  await review("trees", 0, {}, 0.865);
  await review("rise", 0, {}, 0.78);
  await review("volume", 0, {}, 0.62);
  await review("book2", 1, {}, 1, 0.41);
  await review("return2", 2, {}, 1, -0.37);
  await review("dive", 0, {}, 0.42);
  await review("hello", 0);
  await review("garden", 1, {}, 1);
  await review("raft", 1);
  for (const [name, yaw] of [
    ["bowNorth", Math.PI],
    ["bowTurn", 2.32],
    ["bowWest", -Math.PI / 2],
  ] as const) {
    await review(
      name,
      1,
      {
        heading: yaw,
        foxHeading: yaw - Math.PI / 2,
        foxX: -18 + 0.86 * Math.sin(yaw),
        foxZ: 5 + 0.86 * Math.cos(yaw),
        wake: 1,
      },
      0,
      0,
      [0, 0.64, 0.59],
    );
  }
  const lily = {
    x: 11.42,
    z: -7,
    foxX: 12.77,
    foxZ: -6.82,
    moor: 1,
    dock: 2,
    launchX: 4.6,
    launchZ: -7,
  };
  await review("lily", 1, lily);
  for (const dam of [0.12, 0.22, 0.33, 0.41, 0.445, 0.49, 0.58, 0.67, 0.76, 0.88]) {
    await review(`water${Math.round(dam * 1000)}`, 1, {
      ...lily,
      dam,
      height: 0.42 + 4.65 * Math.max(0, (dam - 0.56) / 0.44),
      foxHeight: 0.42 + 4.65 * Math.max(0, (dam - 0.56) / 0.44),
    });
  }
  await review("sluice", 1, { ...lily, dam: 0.5, height: 0.57, foxHeight: 0.57 });
  await review("dam", 1, { ...lily, dam: 1, height: 5.07, foxHeight: 5.07 });
  await review("towers", 2, {}, 1);
  await review("startwheel", 2);
  await review("wheel", 2, { wheel: 1, spin: 1, angle: -0.55 });
  await review("moon", 2, { wheel: 1, spin: 1, angle: -Math.PI / 2, socket: -Math.PI * 0.75 });
  await review("held", 2, {
    wheel: 1,
    spin: 1,
    angle: -Math.PI / 2,
    socket: Math.PI * 0.5,
    foxX: -7,
    foxZ: -18.72,
    foxHeight: 5,
    brake: 1,
  });
  await review("miss", 2, { wheel: 1, spin: 1, angle: 0 });
  await review("align", 2, { wheel: 1, spin: 1, angle: 0, socket: 0 });
  await review("stopped", 2, { angle: 0, socket: 0 });
  await review("span", 2, {
    angle: 0,
    socket: 0,
    x: 7,
    z: 0,
    height: 5,
    foxX: 5.35,
    foxZ: 0,
    foxHeight: 4.7,
    bridge: 1,
  });
  await review("summit", 2, {
    angle: 0,
    socket: 0,
    x: 19,
    z: 0,
    height: 5,
    foxX: 17.3,
    foxZ: 0,
    foxHeight: 5,
    bridge: 1,
  });
  await review("hidden", 2, { wheel: 1, spin: 1, angle: 0, socket: Math.PI * 0.75 });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForFunction(() => (document.querySelector("canvas")?.width ?? 1440) < 800);
  await review("portrait", 2, { wheel: 1, spin: 1, angle: -Math.PI / 2, socket: Math.PI * 0.75 });
  expect(errors).toEqual([]);
});
