import { test, expect } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { join } from "node:path";
test.use({ viewport: { width: 1920, height: 1080 }, launchOptions: { channel: "chrome" } });
test.setTimeout(1200000);
test("capture the complete gameplay walkthrough", async ({ page }) => {
  test.skip(!process.env.CAPTURE_DIR, "Set CAPTURE_DIR for the opt-in local recording");
  const dir = process.env.CAPTURE_DIR;
  if (!dir) return;
  mkdirSync(dir, { recursive: true });
  const errors: string[] = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  const journey = !!process.env.JOURNEY;
  await page.goto(`http://127.0.0.1:5187/tools/studio.html?studio${journey ? "&journey" : ""}`);
  await page.waitForFunction(() => window.capture, undefined, { timeout: 45000 });
  const { fps, frames } = await page.evaluate(() => ({
    fps: window.capture.fps,
    frames: window.capture.frames,
  }));
  const get = async (i: number, clean = false) =>
    Buffer.from(
      await page.evaluate(({ i, clean }) => window.capture.picture(i, clean), { i, clean }),
      "base64",
    );
  if (journey) {
    const peaks = await page.evaluate(() => [window.capture.peakStep, window.capture.peakAcceleration]);
    console.log("Camera travel and acceleration at the focus plane", peaks);
    expect(fps).toBe(60);
    expect(frames).toBe(89.5 * fps);
    expect(peaks[0]).toBeGreaterThan(0);
    expect(peaks[0]).toBeLessThan(34);
    expect(peaks[1]).toBeLessThan(1.5);
    for (let i = 0; i < frames; i += Math.round(fps / 2)) {
      writeFileSync(join(dir, `shot-${i}.jpg`), await get(i));
    }
    for (const [name, t] of Object.entries({ valley: 16.67, first: 30.42, second: 54.58, home: 79.87 })) {
      writeFileSync(join(dir, `${name}.png`), await get(Math.round(t * fps), true));
    }
  } else {
    for (const time of [
      1.5, 3.19, 4.19, 6.7, 10.48, 11.76, 12.15, 13.21, 15.78, 17.13, 18.55, 19.5, 20.125, 20.625, 21.25,
      22.375, 23, 23.5, 24.125, 26.8, 28.05, 31.14, 35.02, 38, 40.5, 42.69, 43.25, 46.6, 50.2, 51.25,
      53.42, 55.55, 57.72, 59.13, 59.9, 60.52, 61.03, 62.94, 65.9, 66.55, 68.94, 71.45, 75.62, 78.79,
      79.48, 80.3, 82.48, 85.26, 90.88, 95.3, 99.14, 99.96, 102.99, 107.55, 112.92, 118.87, 123.73,
      127.13, 131.44, 135.88, 137.53, 139.9, 140.8, 144.58,
    ]) {
      writeFileSync(join(dir, `check-${time}.jpg`), await get(Math.round(time * fps)));
    }
    for (const [name, time] of Object.entries({
      book: 1.55,
      opening: 3.19,
      illustration: 6.7,
      maple: 12.15,
      friends: 17.1,
      flight: 22.375,
      downbeat: 23,
      crossing: 35.02,
      garden: 55.64,
      falls: 59.94,
      dam: 60.96,
      lotus: 82.68,
      turn: 42.69,
      pagoda: 99.97,
      pinwheel: 114.15,
      towers: 133.11,
      lantern: 135.68,
    })) {
      writeFileSync(join(dir, `${name}.png`), await get(Math.round(time * fps), true));
    }
  }
  expect(errors).toEqual([]);
  if (process.env.STILLS_ONLY) return;
  const audio = join(dir, "score.pcm");
  writeFileSync(audio, Buffer.from(await page.evaluate(() => window.capture.score()), "base64"));
  console.log("Audio and review frames ready");
  const encoder = spawn(
    "ffmpeg",
    [
      "-hide_banner",
      "-loglevel",
      "error",
      "-nostdin",
      "-f",
      "image2pipe",
      "-framerate",
      String(fps),
      "-c:v",
      "mjpeg",
      "-i",
      "pipe:0",
      "-f",
      "s16le",
      "-ar",
      "44100",
      "-ac",
      "2",
      "-i",
      audio,
      "-vf",
      "scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p",
      "-c:v",
      "libx264",
      "-preset",
      "fast",
      "-crf",
      "18",
      ...(journey ? ["-maxrate", "24M", "-bufsize", "36M", "-g", "120"] : []),
      "-colorspace",
      "bt709",
      "-color_trc",
      "bt709",
      "-color_primaries",
      "bt709",
      "-af",
      journey ? "volume=6dB" : "volume=7.6dB",
      "-c:a",
      "aac",
      "-b:a",
      "192k",
      "-movflags",
      "+faststart",
      "-y",
      join(dir, "film.mp4"),
    ],
    { stdio: ["pipe", "ignore", "inherit"] },
  );
  const ready = once(encoder, "close");
  try {
    for (let i = 0; i < frames; i++) {
      const jpg = await get(i);
      if (!encoder.stdin.write(jpg)) await once(encoder.stdin, "drain");
      if (i % (fps * 10) === 0) console.log("Encoded", i / fps, "seconds");
    }
  } finally {
    encoder.stdin.end();
  }
  const [code] = await ready;
  expect(code).toBe(0);
  expect(errors).toEqual([]);
});
