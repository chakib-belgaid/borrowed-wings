import { test, expect, type Page } from "@playwright/test";
test.use({ viewport: { width: 1440, height: 810 }, launchOptions: { channel: "chrome" } });
test.setTimeout(80000);
const url = process.env.GAME_URL ?? "http://127.0.0.1:5187/";
const snap = (p: Page, name: string) =>
  p.screenshot({ path: `test-results/${name}.png`, animations: "disabled" });
async function ready(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (e) => {
    if (e.type() === "error") errors.push(e.text());
  });
  await page.goto(url);
  await expect(page.locator("#open")).toBeVisible({ timeout: 15000 });
  const phone = page.viewportSize()?.width === 390;
  await snap(page, phone ? "phone-cover" : "closed-cover");
  if (phone) await page.locator("#open").tap();
  else await page.locator("#open").click();
  await expect(page.locator("#enter")).toBeVisible({ timeout: 15000 });
  await snap(page, page.viewportSize()?.width === 390 ? "phone-book" : "cover");
  await page.locator("#enter").click();
  await expect(page.locator("#start")).toBeVisible({ timeout: 15000 });
  const stage = (name: string) =>
    expect(page.locator("canvas")).toHaveAttribute("data-stage", name, { timeout: 16000 });
  return { errors, stage };
}
test("play with the keyboard, reverse, recover a short bridge and reunite", async ({ page }) => {
  const { errors, stage } = await ready(page);
  await snap(page, "title");
  await page.getByRole("button", { name: "Pause and controls" }).click();
  await snap(page, "menu");
  await page.keyboard.press("Escape");
  await page.keyboard.press("m");
  await expect(page.locator("#audio")).toHaveAttribute("aria-label", "Enable sound");
  await page.keyboard.press("m");
  const fold = () => page.keyboard.press("Space");
  await fold();
  await page.waitForTimeout(620);
  await fold();
  const crease = await page.locator("canvas").getAttribute("data-fold");
  expect(Number(crease)).toBeGreaterThan(0.1);
  await page.keyboard.press("z");
  await expect(page.locator("#start")).toBeVisible();
  await fold();
  await stage("maple");
  await snap(page, "here");
  await fold();
  await stage("flight");
  await page.keyboard.down("ArrowRight");
  await until(page, "x", -1.56, 1);
  await snap(page, "glide");
  await until(page, "x", 4.92, 1);
  await page.keyboard.up("ArrowRight");
  await expect(page.locator("canvas")).toHaveAttribute("data-landing", "5.87");
  await fold();
  await stage("water");
  await fold();
  await expect(page.locator("#next")).toContainText("Take flight");
  await snap(page, "short");
  await fold();
  await stage("flight");
  await page.keyboard.down("a");
  await until(page, "x", 4.07, -1);
  await expect(page.locator("canvas")).toHaveAttribute("data-landing", "3.14");
  await page.keyboard.up("a");
  await fold();
  await stage("water");
  await snap(page, "water");
  await fold();
  await expect(page.locator("canvas")).toHaveAttribute("data-fold", "1.00");
  await page.waitForTimeout(2040);
  await snap(page, "walk");
  await stage("home");
  await expect(page.locator("#replay")).toBeVisible();
  await snap(page, "won");
  await page.locator("#lower").click();
  await expect(page.locator("canvas")).toHaveAttribute("data-fold", "0.00");
  await page.locator("#replay").click();
  await stage("leaf");
  expect(errors).toEqual([]);
});
test("phone-sized touch route through all three spreads", async ({ browser }) => {
  test.setTimeout(190000);
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const { stage, errors } = await ready(page);
  await snap(page, "phone");
  await page.locator("#start").tap();
  await stage("maple");
  await snap(page, "phone-fox");
  await expect(page.locator("#carry")).toHaveCount(0);
  await page.keyboard.press("c");
  await stage("maple");
  await page.locator("#next").tap();
  await stage("flight");
  await snap(page, "phone-air");
  const pad = await page.locator("#pad").boundingBox();
  if (!pad) throw Error("Missing movement pad");
  const session = await page.context().newCDPSession(page);
  await session.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: pad.x + pad.width * 0.91, y: pad.y + pad.height * 0.5 }],
  });
  await until(page, "x", 2.57, 1);
  await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect(page.locator("canvas")).toHaveAttribute("data-landing", "3.14");
  await page.locator("#next").tap();
  await stage("water");
  await page.locator("#next").tap();
  await stage("home");
  await expect(page.locator("#replay")).toBeVisible();
  await snap(page, "phone-won");
  const c = page.locator("canvas");
  const wait = async (n: number, turn = true) => {
    await expect(c).toHaveAttribute("data-chapter", String(n), { timeout: 16000 });
    if (turn) {
      await expect(c).toHaveAttribute("data-view", "book", { timeout: 16000 });
      await page.locator("#enter").tap();
    }
    await expect(c).toHaveAttribute("data-view", "play", { timeout: 16000 });
  };
  const drag = async (axis: string, goal: number, d = 1) => {
    await session.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [
        {
          x: pad.x + pad.width * (axis === "x" ? 0.5 + 0.41 * d : 0.5),
          y: pad.y + pad.height * (axis === "z" ? 0.5 + 0.41 * d : 0.5),
        },
      ],
    });
    await until(page, axis, goal, d);
    await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  };
  await page.locator("#turn").tap();
  await wait(2);
  await snap(page, "phone-garden");
  await drag("z", -6.91, -1);
  await drag("x", 4.25);
  await page.locator("#next").tap();
  await expect(page.locator("#next")).toHaveText(/Fold raft/);
  await page.locator("#next").tap();
  await stage("raised");
  await snap(page, "phone-pad");
  await drag("x", 21);
  await page.locator("#continue").tap();
  await wait(3);
  await page.locator("#next").tap();
  await stage("turning");
  await expect(page.locator("#brake")).toBeDisabled();
  const rotate = async (count: number, braked = false) => {
    for (let i = 0; i < count; i++) {
      await page.locator("#wheelRight").tap();
      await stage("rotating");
      await stage(braked ? "braked" : "turning");
    }
  };
  await rotate(1);
  await snap(page, "phone-wheel");
  await page.locator("#brake").tap();
  await stage("braked");
  await rotate(3, true);
  await snap(page, "phone-brake");
  await page.locator("#brake").tap();
  await stage("turning");
  await rotate(2);
  await snap(page, "phone-aligned");
  await page.locator("#next").tap();
  await stage("still");
  await expect(c).toHaveAttribute("data-aligned", "true");
  await drag("x", 7.36);
  await page.locator("#next").tap();
  await stage("span");
  await snap(page, "phone-span");
  await drag("x", 19.8);
  await expect(page.locator("#stay")).toBeVisible({ timeout: 15000 });
  await snap(page, "phone-end");
  await page.locator("#stay").tap();
  await wait(3, false);
  await page.locator("#atlas").tap();
  await expect(page.locator("#previous")).toBeVisible();
  await page.waitForTimeout(880);
  await snap(page, "phone-last");
  expect(errors).toEqual([]);
  await page.close();
});
test("drag a crease and reverse it", async ({ page }) => {
  const { stage, errors } = await ready(page);
  const spark = await page
    .locator("#spark")
    .evaluate((el) => [el.getBoundingClientRect().left, el.getBoundingClientRect().top]);
  const [x, y] = spark;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y - 94, { steps: 5 });
  await page.mouse.up();
  const v = Number(await page.locator("canvas").getAttribute("data-fold"));
  expect(v).toBeGreaterThan(0.3);
  expect(v).toBeLessThan(0.7);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 147, { steps: 6 });
  await page.mouse.up();
  await stage("leaf");
  await expect(page.locator("#start")).toBeVisible();
  expect(errors).toEqual([]);
});

async function until(page: Page, key: string, value: number, dir: number) {
  await page.waitForFunction(
    ([k, v, d]: [string, number, number]) => {
      const canvas = document.querySelector("canvas");
      return canvas && (Number(canvas.dataset[k]) - v) * d > 0;
    },
    [key, value, dir] as [string, number, number],
    { timeout: 8000 },
  );
}
test("walk, orbit, glide upriver and back, cross with the fox, and explore on foot", async ({ page }) => {
  const { errors, stage } = await ready(page);
  const c = page.locator("canvas");
  const hold = async (key: string, axis: string, n: number, d: number) => {
    await page.keyboard.down(key);
    await until(page, axis, n, d);
    await page.keyboard.up(key);
  };
  const fold = () => page.keyboard.press("Space");
  await fold();
  await stage("maple");
  await page.mouse.move(1010, 350);
  await page.mouse.down();
  await page.mouse.move(162, 364, { steps: 9 });
  await page.mouse.up();
  await until(page, "yaw", 3, 1);
  await snap(page, "over-shoulder");
  await page.mouse.wheel(0, -60);
  await until(page, "zoom", 0.97, -1);
  await hold("j", "yaw", 6.29, 1);
  await page.keyboard.press("r");
  await expect(c).toHaveAttribute("data-yaw", "0.000");
  await hold("w", "z", -1.62, -1);
  await hold("s", "z", 0.18, 1);
  await fold();
  await stage("flight");
  await hold("d", "x", -0.79, 1);
  await hold("q", "altitude", -0.43, -1);
  await hold("w", "z", -7.35, -1);
  await snap(page, "low-run");
  await hold("e", "altitude", 4.3, 1);
  await hold("w", "z", -15.42, -1);
  await snap(page, "upriver");
  await expect(page.locator("#bearing")).toBeVisible();
  await hold("s", "z", -0.23, 1);
  await hold("d", "x", 2.61, 1);
  await expect(c).toHaveAttribute("data-landing", "3.14");
  await fold();
  await stage("water");
  await fold();
  await stage("home");
  await page.locator("#wander").click();
  await hold("a", "x", 0.44, -1);
  await page.waitForTimeout(330);
  await snap(page, "standing-on-bridge");
  await fold();
  await expect(c).toHaveAttribute("data-fold", "1.00");
  await hold("a", "x", -4.39, -1);
  await until(page, "fox", -2.82, -1);
  await hold("d", "x", 4.88, 1);
  await until(page, "fox", 3.1, 1);
  await fold();
  await expect(c).toHaveAttribute("data-fold", "0.00");
  await page.keyboard.press("c");
  await stage("home");
  await expect(c).toHaveAttribute("data-form", "maple");
  expect(errors).toEqual([]);
});
