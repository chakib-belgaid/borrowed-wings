import { test, expect } from "@playwright/test";
import { passages } from "../src/ui/story";
const url = process.env.GAME_URL ?? "http://127.0.0.1:5187/";
test.use({ viewport: { width: 1440, height: 810 }, launchOptions: { channel: "chrome" } });
test.setTimeout(52000);
test("the installed English narrator starts only on request, follows page turns and respects mute", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  // Observe the browser's real utterances and completion callbacks.
  await page.addInitScript(() => {
    localStorage.setItem("borrowed-wings.completed", "1");
    const say = SpeechSynthesis.prototype.speak;
    SpeechSynthesis.prototype.speak = function (line) {
      document.body.dataset.local = String(line.voice?.localService);
      document.body.dataset.words = line.text;
      line.addEventListener("start", () => {
        document.body.dataset.started = line.text;
      });
      line.addEventListener("end", () => {
        document.body.dataset.ended = line.text;
      });
      line.addEventListener("error", (event) => {
        document.body.dataset.speechError = event.error;
      });
      return say.call(this, line);
    };
  });
  await page.goto(url);
  const read = page.locator("#listen"),
    body = page.locator("body");
  await page.locator("#open").click();
  await expect(read).toBeVisible({ timeout: 8000 });
  await expect(body).not.toHaveAttribute("data-words", /.+/);
  await expect(read).toBeEnabled({ timeout: 5000 });
  await read.click();
  await expect(body).toHaveAttribute("data-local", "true");
  await expect(body).toHaveAttribute("data-started", passages[0], { timeout: 8000 });
  await expect(body).toHaveAttribute("data-ended", passages[0], { timeout: 16000 });
  await page.locator("#forward").click();
  await expect(body).toHaveAttribute("data-started", passages[1], { timeout: 8000 });
  await page.locator("#audio").click();
  await expect(read).toHaveAttribute("aria-pressed", "false");
  await expect.poll(() => page.evaluate(() => speechSynthesis.speaking)).toBe(false);
  await page.locator("#previous").click();
  await expect(page.locator("#passage")).toHaveText(passages[0]);
  await expect(body).toHaveAttribute("data-words", passages[1]);
  expect(errors).toEqual([]);
});

test("no remote fallback when only a network voice is available", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(speechSynthesis, "getVoices", {
      value: () => [{ lang: "en-US", localService: false }],
    });
  });
  await page.goto(url);
  await page.locator("#open").click();
  await expect(page.locator("#passage")).toBeVisible();
  await expect(page.locator("#listen")).toBeDisabled();
  await expect(page.locator("#enter")).toBeEnabled();
});

test("automatic entry waits for the last word of a long narration", async ({ page }) => {
  // Hold the final speech event so this test does not depend on device speed.
  await page.addInitScript(() => {
    Object.defineProperty(speechSynthesis, "getVoices", {
      value: () => [{ lang: "en-US", localService: true }],
    });
    Object.defineProperty(SpeechSynthesisUtterance.prototype, "voice", { writable: true });
    SpeechSynthesis.prototype.speak = (line) => {
      line.dispatchEvent(new Event("start"));
      window.addEventListener("lastword", () => line.dispatchEvent(new Event("end")), { once: true });
    };
  });
  await page.goto(url);
  await page.locator("#open").click();
  await page.locator("#listen").click();
  await expect(page.locator("#countdown")).toHaveText("Finishing narration", { timeout: 14500 });
  await page.waitForTimeout(1000);
  const c = page.locator("canvas");
  await expect(c).toHaveAttribute("data-view", "book");
  await page.evaluate(() => window.dispatchEvent(new Event("lastword")));
  await expect(c).toHaveAttribute("data-view", "zoom", { timeout: 2000 });
});
