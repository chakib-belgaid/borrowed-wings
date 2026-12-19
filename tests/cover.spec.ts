import { test, expect } from "@playwright/test";
import { passages } from "../src/ui/story";
test.use({ viewport: { width: 1440, height: 810 }, launchOptions: { channel: "chrome" } });
test.setTimeout(100000);

test("reread a finished book from the cover, then return to the beginning", async ({ page }) => {
  const failures: string[] = [];
  page.on("pageerror", (e) => failures.push(e.message));
  page.on("console", (e) => {
    if (e.type() === "error") failures.push(e.text());
  });
  const snap = (name: string) =>
    page.screenshot({ path: `test-results/${name}.jpg`, quality: 95, type: "jpeg" });
  async function size(width: number, height: number, name: string) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(330);
    expect(await page.locator("canvas").boundingBox()).toMatchObject({ x: 0, y: 0, width, height });
    await snap(name);
  }
  await page.addInitScript(() => {
    localStorage.setItem("borrowed-wings.completed", "3");
    Object.defineProperty(window, "speechSynthesis", {
      get() {
        throw new Error("The book must not access the device speech service");
      },
    });
  });
  await page.goto(process.env.GAME_URL ?? "http://127.0.0.1:5187/");
  const c = page.locator("canvas");
  const is = (k: string, v: string) => expect(c).toHaveAttribute(`data-${k}`, v, { timeout: 18000 });
  await is("view", "cover");
  await is("completed", "3");
  await snap("initial");
  await size(390, 844, "cover-phone");
  await size(844, 390, "cover-wide");
  await size(1440, 810, "closed");
  await page.locator("#open").click();
  await page.waitForTimeout(770);
  await snap("opening");
  await is("view", "book");
  const spread = async (n: number) => {
    await is("chapter", String(n));
    await is("view", "book");
    await expect(page.locator("#passage")).toHaveText(passages[n - 1]);
    await expect(page.locator("#passage")).toBeVisible();
    await expect(page.locator("#listen")).toHaveCount(0);
    await expect(page.locator("#enter")).toBeVisible();
  };
  await spread(1);
  await page.waitForTimeout(770);
  await snap("open-saved");
  await page.locator("#forward").click();
  await spread(2);
  await size(390, 844, "library-phone");
  await size(844, 390, "library-wide");
  await size(1440, 810, "library");
  await page.keyboard.press("ArrowRight");
  await spread(3);
  await expect(page.locator("#forward")).toContainText("Finish book");
  await page.locator("#forward").click();
  await is("view", "end");
  await expect(page.locator("#final p")).toHaveText(passages[3]);
  await size(390, 844, "end-phone");
  await size(844, 390, "end-wide");
  await size(810, 810, "end-square");
  await size(1440, 810, "end");
  await page.locator("#browse").click();
  await spread(3);
  await page.locator("#previous").click();
  await spread(2);
  await page.keyboard.press("p");
  await spread(1);
  await expect(page.locator("#previous")).toBeHidden();
  await page.mouse.move(991, 410);
  await page.mouse.down();
  await page.mouse.move(370, 409, { steps: 10 });
  await page.mouse.up();
  await spread(2);
  await page.keyboard.press("n");
  await spread(3);
  await page.locator("#enter").click();
  await is("view", "play");
  await is("solved", "false");
  await page.locator("#continue").click();
  await is("view", "end");
  await page.locator("#again").click();
  await is("chapter", "1");
  await is("view", "book");
  await is("completed", "3");
  await expect(page.locator("#forward")).toBeVisible();
  expect(failures).toEqual([]);
});
