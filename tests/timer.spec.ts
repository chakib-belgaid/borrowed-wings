import { test, expect } from "@playwright/test";
const url = process.env.GAME_URL ?? "http://127.0.0.1:5187/";
test.use({ viewport: { width: 1440, height: 810 }, launchOptions: { channel: "chrome" } });
test.setTimeout(52000);

test("the first unread page waits while the mouse moves and then enters once", async ({ page }, info) => {
  const view = page.locator("canvas");
  const timer = page.locator("#countdown");
  const snap = (name: string) => page.screenshot({ path: info.outputPath(`${name}.jpg`), quality: 95 });
  await page.addInitScript(() => localStorage.setItem("borrowed-wings.completed", "1"));
  await page.goto(url);
  await page.locator("#open").click();
  await expect(page.locator("#forward")).toBeVisible({ timeout: 12000 });
  await expect(timer).toBeHidden();
  await page.keyboard.press("ArrowRight");
  await expect(timer).toHaveText("Unfolds in 8s", { timeout: 9000 });
  await expect(timer).toHaveText("Unfolds in 6s");
  await snap("reading");
  await page.mouse.move(820, 312);
  await expect(timer).toContainText("Paused");
  const paused = await timer.textContent();
  await snap("waiting");
  await page.waitForTimeout(1200);
  await page.mouse.move(717, 388);
  await page.waitForTimeout(1350);
  await expect(timer).toHaveText(paused ?? "");
  await expect(timer).toHaveText(paused?.replace(/Paused · (\d)s left/, "Unfolds in $1s") ?? "", {
    timeout: 1600,
  });
  await expect(view).toHaveAttribute("data-view", "zoom", { timeout: 9000 });
  await expect(view).toHaveAttribute("data-view", "play", { timeout: 12000 });
  await expect(view).toHaveAttribute("data-chapter", "2");
  await page.keyboard.press("b");
  await expect(view).toHaveAttribute("data-view", "book", { timeout: 8500 });
  await expect(timer).toBeHidden();
  await expect(page.locator("#enter")).toContainText("Return to the page");
});

test("holding a finger keeps the timer paused and Space still enters now", async ({ browser }, info) => {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  await page.goto(url);
  await page.locator("#open").tap();
  const timer = page.locator("#countdown");
  await expect(timer).toHaveText("Unfolds in 8s", { timeout: 12000 });
  await expect(timer).toHaveText("Unfolds in 7s");
  const touch = await page.context().newCDPSession(page);
  await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 190, y: 433 }] });
  await expect(timer).toContainText("Paused");
  const paused = await timer.textContent();
  await page.waitForTimeout(2600);
  await expect(timer).toHaveText(paused ?? "");
  await page.screenshot({ path: info.outputPath("phone.jpg"), quality: 95 });
  await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await page.waitForTimeout(1100);
  await expect(timer).toHaveText(paused ?? "");
  await expect(timer).toContainText("Unfolds in");
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForTimeout(400);
  await page.screenshot({ path: info.outputPath("wide.jpg"), quality: 95 });
  await page.keyboard.press("Space");
  await expect(page.locator("canvas")).toHaveAttribute("data-view", "zoom", { timeout: 1800 });
  await page.close();
});
