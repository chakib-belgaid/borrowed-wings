import { test, expect } from "@playwright/test";
import type { Valley } from "../src/simulation/valley";
test.use({ viewport: { width: 1440, height: 810 }, launchOptions: { channel: "chrome" } });
test.setTimeout(80000);
test("Orbit, crossing, banks and low flight", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (e) => {
    if (e.type() === "error") {
      errors.push(e.text());
      console.error(e.text());
    }
  });
  await page.goto("http://127.0.0.1:5187/?studio");
  await page.waitForFunction(() => window.preview, undefined, { timeout: 15000 });
  const base = { anchor: 3.14, x: 4.5, foxX: 3.25, foxZ: 0.64 };
  const flight: Partial<Valley> = { stage: "flight", height: 1.55, x: 0.55, vx: 3, heading: 1.55 };
  const collection: Record<string, [Partial<Valley>, number[]?]> = {
    upEnd: [{ ...flight, x: 0, z: -24, height: 2.1, heading: Math.PI }, [0, 0.13, 0.86]],
    downEnd: [{ ...flight, x: 0, z: 24, height: 3.2, heading: 0 }, [Math.PI, 0.17, 0.89]],
    westEnd: [{ ...flight, x: -16, z: 10, height: 6, heading: 1.55 }, [-1.57, 0.22, 1]],
    eastOut: [{ ...flight, x: 16, z: -16, height: 10.4, heading: 1.55 }, [-1.57, 0.48, 0.95]],
    opening: [{ stage: "leaf" }],
    companion: [{ stage: "maple" }],
    flight: [flight],
    bridge: [{ ...base, stage: "water", fold: 1, walk: 0.53 }],
    reverse: [{ ...base, stage: "water", fold: 1, walk: 0.53 }, [Math.PI, 0.17, 1.3]],
    low: [
      { ...flight, x: 0, z: -5.5, height: -0.75, heading: Math.PI, vz: -4, vx: 0 },
      [-0.22, 0.11, 0.84],
    ],
    high: [{ ...flight, height: 7.33, z: 8.25 }, [0.62, 0.51, 1.13]],
    close: [{ stage: "maple" }, [-0.66, 0.18, 0.61]],
    far: [{ stage: "water", x: 4.45, anchor: 5.87 }],
    water: [{ ...base, stage: "water", foxX: -3.67 }],
    middle: [{ stage: "maple", fold: 0.56 }],
    under: [{ stage: "maple" }, [1.52, 0.17, 0.89]],
    hillside: [
      {
        ...base,
        stage: "home",
        elapsed: 6,
        walk: 1,
        free: true,
        x: 10.2,
        z: -15,
        height: 1.96,
        foxX: 8.76,
        foxZ: -15,
      },
      [-1.3, 0.28, 0.84],
    ],
  };
  for (let i = 0; i < 8; i++) {
    collection[`walk${i}`] = [
      {
        stage: "maple",
        explored: true,
        x: -5.5,
        z: 3.26,
        height: 0.128,
        heading: 1.27,
        pace: 1,
        stride: (i * Math.PI) / 4,
      },
      [-0.13, 0.205, 0.48],
    ];
  }
  for (const [name, [state, cam]] of Object.entries(collection)) {
    await page.evaluate(({ state, cam }) => window.preview({ ...state, time: 3.9 }, cam), { state, cam });
    await page.screenshot({ path: `test-results/${name}.jpg`, type: "jpeg", quality: 94 });
  }
  expect(errors).toEqual([]);
});
