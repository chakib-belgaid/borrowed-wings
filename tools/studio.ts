import { passages } from "../src/ui/story";
import { titles as chapters, folios } from "../src/simulation/spreads";
import { demo, orbitTime } from "./timing";
import { compose, director } from "./direction";
import { motion, place, pose, stabilize, taps, type Pose } from "./motion";
import { makeStage, type FilmSurface } from "../src/render/stage";
import { Score } from "../src/ui/sound";
import { range } from "../src/simulation/valley";
import { take, shot, shutter, seconds as longSeconds, fps as longFps } from "./replay";

const short = new URLSearchParams(location.search).has("journey");
const seconds = short ? demo.seconds : longSeconds,
  fps = short ? demo.fps : longFps;
const source = document.querySelector<FilmSurface>("#scene");
if (!source) throw new Error("Missing render surface");
const { states, audio, exposures } = take(short);
let current = 0,
  sample = 0,
  horizon = true;
const planned: Pose[] = [];
let path: Pose[] | undefined;
if (short) {
  const direct = director();
  source.direct = (camera, subject, carrier, mountains, table) => {
    const b = exposures[current][sample];
    if (!path) {
      compose(b, current / fps, camera, subject);
      planned.push(pose(camera, subject));
      return false;
    }
    place(path, current, shutter[sample], camera, subject);
    mountains.scale.y = 1 - 0.39 * range(b.reveal, 0.34, 0.68);
    if (b.reveal) mountains.visible = horizon;
    if (b.reveal || b.pages[2].wheel) table.visible = !horizon;
    direct(b, (current + shutter[sample]) / fps, camera, subject, carrier);
    return true;
  };
}
const scene = await makeStage(source);
const frames = states.length;
function position(i: number, tap = 0) {
  const t = (i + shutter[tap]) / fps;
  current = i;
  sample = tap;
  const b = short ? exposures[i][tap] : states[i];
  Object.assign(scene.orbit, shot(short ? orbitTime(b.clock) : t));
  if (short && t >= 14.3 && t < 15.5) {
    scene.orbit.pitch += 0.035 * (range(t, 14.3, 15.5) - Number(b.current.stage === "flight"));
  }
  return b;
}
if (short) {
  for (let i = 0; i < frames; i++) {
    const b = position(i);
    scene.draw(b.pages[0], false, true, b);
  }
  path = stabilize(planned, fps);
}
const travel = motion(path ?? []);
const frame = document.createElement("canvas");
const w = 1920,
  h = 1080;
frame.width = w;
frame.height = h;
const ctx = frame.getContext("2d", { alpha: false });
if (!ctx) throw new Error("Missing film surface");
const titles: [number, number, string, "left" | "right" | "low"][] = short
  ? [
      [11.02, 14.18, "I folded a fallen leaf into a fox.", "right"],
      [15.39, 18.86, "“That light knows the way home,” he said.", "low"],
      [21.06, 25.2, "I traded my wings for a bridge.", "low"],
      [38.37, 42.38, "We followed the light to the ivory lotus.", "low"],
      [43.25, 46.6, "I folded our raft into a dam.", "low"],
      [64.28, 67.17, "The fox held the stairs still.", "low"],
      [67.22, 71.16, "I turned the gate to face us.", "low"],
      [74.6, 78.32, "One last fold.", "low"],
    ]
  : [
      [14.17, 17.27, "Fold a leaf into a fox.", "right"],
      [17.64, 21.1, "Borrow the maple’s wings.", "low"],
      [21.9, 26.4, "One red sheet. One shape at a time.", "low"],
      [27.21, 30.36, "Your fox needs a way across.", "left"],
      [30.65, 33.86, "Trade your wings for a bridge.", "low"],
      [53.63, 56.7, "Ride the sheet into the garden.", "low"],
      [57.99, 61.29, "Stop the waterfall with the raft.", "low"],
      [61.44, 65.53, "The gate is out of reach.", "low"],
      [66.03, 70.47, "Undo the fold.", "low"],
      [72.54, 77.0, "Try the ivory lotus.", "low"],
      [78.02, 83.3, "Let the water lift you.", "low"],
      [101.85, 105.33, "Catch the wind in a pinwheel.", "low"],
      [105.52, 109.37, "Send the fox to the moon brake.", "low"],
      [109.72, 114.57, "With the stairs held, turn the far gate.", "low"],
      [114.79, 118.62, "Call your companion back.", "low"],
      [118.82, 122.21, "Now the two arrows can meet.", "low"],
      [122.51, 125.89, "Take back the sheet.", "low"],
      [128.02, 131.8, "One last bridge.", "low"],
    ];
function veil(c: CanvasRenderingContext2D, x: number, y: number, width: number, height: number) {
  c.save();
  c.translate(x, y);
  c.scale(width, height);
  const halo = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  halo.addColorStop(0, "#fff1cbee");
  halo.addColorStop(0.51, "#fff3d4b8");
  halo.addColorStop(1, "#fff3d400");
  c.fillStyle = halo;
  c.fillRect(-1, -1, 2, 2);
  c.restore();
}
const opacity = (t: number, a: number, b: number) => range(t, a, a + 0.63) * (1 - range(t, b - 0.58, b));
function caption(c: CanvasRenderingContext2D, t: number) {
  const bookTimes = short
    ? [
        [4.05, 7.63],
        [31.88, 35.04],
        [55.51, 58.8],
      ]
    : [
        [4.46, 9.97],
        [44.49, 49.39],
        [92.78, 97.68],
      ];
  for (const [i, [start, end]] of bookTimes.entries()) {
    if (t < start || t > end) continue;
    c.save();
    c.globalAlpha = opacity(t, start, end);
    c.textAlign = "center";
    c.fillStyle = "#ffdf91";
    c.shadowColor = "#051817";
    c.shadowBlur = 8;
    c.font = "27px Baskerville, Georgia, serif";
    c.fillText(`${folios[i]}    ·    ${chapters[i]}`, w / 2, 58);
    c.font = "italic 41px Baskerville, Georgia, serif";
    c.fillStyle = "#fff4d9";
    const story = short
      ? [
          "A lantern waited across the river.",
          "The lantern rose above the lilies.",
          "“My turn to help,” said the fox.",
        ]
      : passages;
    c.fillText(story[i], w / 2, 117, w * 0.89);
    c.restore();
  }
  const last = short ? 84.9 : 141.73;
  if (t > last) {
    c.save();
    c.globalAlpha = opacity(t, last, seconds - 0.42);
    c.textAlign = "center";
    c.translate(w * 0.72, h * 0.455);
    c.fillStyle = "#ffdf91";
    c.font = "26px Georgia, serif";
    c.fillText("✦", -3, -126);
    c.fillRect(-120, -136, 85, 1);
    c.fillRect(30, -136, 85, 1);
    c.fillStyle = "#fff4d9";
    c.font = "149px Baskerville, Georgia, serif";
    c.fillText("The End", 0, 46);
    c.fillStyle = "#ffdf91";
    c.font = "italic 43px Baskerville, Georgia, serif";
    const split = passages[3].indexOf(" The fox");
    c.fillText(passages[3].slice(0, split), 0, 146);
    c.fillText(passages[3].slice(split + 1), 0, 203, w * 0.43);
    c.restore();
  }
  for (const [a, b, copy, pos] of titles) {
    if (t < a || t >= b) continue;
    const x = pos === "left" ? w * 0.235 : pos === "right" ? w * 0.717 : w * 0.5;
    const y = pos === "low" ? h * 0.88 : h * 0.32;
    c.save();
    c.globalAlpha = opacity(t, a, b);
    c.font = "italic 52px Baskerville, Georgia, serif";
    c.textAlign = "center";
    const wi = c.measureText(copy).width;
    if (pos === "low") {
      const grad = c.createLinearGradient(0, h * 0.66, 0, h);
      grad.addColorStop(0, "#13203300");
      grad.addColorStop(1, "#11192ee6");
      c.fillStyle = grad;
      c.fillRect(0, h * 0.66, w, h * 0.34);
      c.fillStyle = "#fff6de";
      c.shadowColor = "#140e09";
      c.shadowBlur = 9;
    } else {
      veil(c, x, y - 14, wi * 0.87 + 90, 184);
      c.fillStyle = "#392519";
    }
    c.fillText(copy, x, y);
    c.restore();
  }
}
function expose(i: number, clean: boolean, tap: number, prior: number) {
  if (!ctx || !source) throw new Error("Capture surface unavailable");
  const b = position(i, tap);
  // The desk reaches behind the distant scenery. Fade the two together
  // so its edge never snaps into the sky as the camera tilts up or down.
  const flat = short ? Math.max(range(b.reveal, 0.31, 0.59), range(b.pages[2].wheel, 0, 0.34)) : 0;
  horizon = flat < 1;
  scene.draw(b.pages[0], false, !clean, b);
  // The river surface crosses the sheet in one frame. Let the printed
  // illustration show through the relief until the first folds clear it.
  const ink = short && b.pop > 0 ? range(b.reveal, 0.861, 0.995) : 0;
  // Accumulate each instant with equal weight. Where two layers overlap,
  // reserve the second layer's contribution in the running average.
  const mix = ink || (flat < 1 ? flat : 0);
  ctx.globalAlpha = prior === 0 ? 1 : (1 - mix) / (prior + 1 - mix);
  ctx.drawImage(source, 0, 0, w, h);
  if (mix > 0) {
    horizon = false;
    const paper = ink > 0 ? Object.create(b, { pop: { value: 0 } }) : b;
    scene.draw(b.pages[0], false, !clean, paper);
    ctx.globalAlpha = mix / (prior + 1);
    ctx.drawImage(source, 0, 0, w, h);
  }
  ctx.globalAlpha = 1;
}

function picture(i: number, clean = false) {
  if (!ctx) throw new Error("Capture surface unavailable");
  const t = i / fps;
  const b = states[i];
  const sweep =
    (b.curl > 0 && b.curl < 1) || (b.cover > 0 && b.cover < 1) || b.current.stage === "rotating";
  const samples = short && !clean ? taps(travel[i].speed, sweep) : [0];
  for (const [n, tap] of samples.entries()) expose(i, clean, tap, n);
  if (!clean) {
    caption(ctx, t);
    const black = 1 - range(t, 0, 0.68) + range(t, seconds - (short ? 0.7 : 1.47), seconds - 0.05);
    if (black > 0) {
      ctx.fillStyle = `rgba(25,20,17,${black})`;
      ctx.fillRect(0, 0, w, h);
    }
  }
  return frame.toDataURL(clean ? "image/png" : "image/jpeg", 0.965).split(",")[1];
}
// Pass a small bell across the stereo field with the moving light. Let
// its decay carry over the rustle into the following chapter.
function chimes(ctx: OfflineAudioContext, master: GainNode) {
  for (const [at, base] of [
    [30.68, 587.33],
    [54.3, 440],
  ]) {
    for (const [offset, multiple, pan] of [
      [-1.08, 1, 0.65],
      [-0.22, 1.5, 0],
      [0.59, 2, -0.65],
    ]) {
      const t = at + offset;
      const place = ctx.createStereoPanner();
      place.pan.setValueAtTime(pan, t);
      place.pan.linearRampToValueAtTime(-0.49, t + 1.6);
      place.connect(master);
      for (const [harmonic, level, decay] of [
        [1, 0.038, 3.98],
        [2.01, 0.012, 1.95],
        [2.63, 0.006, 0.89],
      ]) {
        const note = ctx.createOscillator(),
          gain = ctx.createGain();
        note.frequency.value = base * multiple * harmonic;
        note.connect(gain).connect(place);
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(level, t + 0.026);
        gain.gain.exponentialRampToValueAtTime(0.00001, t + decay);
        note.start(t);
        note.stop(t + decay);
      }
    }
  }
}

async function score() {
  const rate = 44100;
  const audioCtx = new OfflineAudioContext(2, rate * seconds, rate);
  const music = new Score(audioCtx);
  music.fill(seconds);
  if (short) chimes(audioCtx, music.master);
  for (const { at, cue } of audio) music.play(cue, at);
  music.master.gain.setValueAtTime(0.63, seconds - 3.1);
  music.master.gain.linearRampToValueAtTime(0, seconds - 0.14);
  const buffer = await audioCtx.startRendering();
  const pcm = new Int16Array(buffer.length * 2);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < buffer.length; i++)
      pcm[i * 2 + channel] = Math.round(32767 * Math.tanh(data[i] * 1.7));
  }
  const bytes = new Uint8Array(pcm.buffer);
  const out = [];
  for (let i = 0; i < bytes.length; i += 24576)
    out.push(btoa(String.fromCharCode(...bytes.subarray(i, i + 24576))));
  return out.join("");
}
const peakStep = Math.max(0, ...travel.map((m) => m.speed));
const peakAcceleration = Math.max(0, ...travel.map((m) => m.acceleration));
Object.assign(window, { capture: { frames, fps, picture, score, peakStep, peakAcceleration } });
