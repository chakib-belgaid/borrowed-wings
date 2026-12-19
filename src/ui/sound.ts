import type { Valley } from "../simulation/valley";
type Cue = Parameters<Valley["cue"]>[0];
const notes = [
  50, 57, 62, 64, 69, 67, 62, 57, 48, 55, 60, 62, 67, 64, 62, 55, 43, 50, 57, 62, 67, 69, 62, 57, 45, 52,
  57, 64, 62, 60, 57, 52,
];
const pitch = (n: number) => 440 * 2 ** ((n - 69) / 12);

export class Score {
  readonly master: GainNode;
  private noise: AudioBuffer;
  private echo: DelayNode;
  private played = 0;
  private start: number;
  constructor(private ctx: BaseAudioContext) {
    this.start = ctx.currentTime;
    this.master = ctx.createGain();
    this.master.gain.value = 0.63;
    this.master.connect(ctx.destination);
    // A very quiet stream, with a second low band for wind through the paper.
    this.noise = ctx.createBuffer(2, ctx.sampleRate * 3, ctx.sampleRate);
    let seed = 127;
    for (let i = 0; i < 2; i++) {
      const channel = this.noise.getChannelData(i);
      for (let j = 0; j < channel.length; j++) {
        seed = Math.imul(seed, 48271) >>> 0;
        channel[j] = seed / 2147483648 - 1;
      }
    }
    for (const [hz, vol] of [
      [420, 0.14],
      [1480, 0.039],
    ]) {
      const source = ctx.createBufferSource(),
        filter = ctx.createBiquadFilter(),
        gain = ctx.createGain();
      source.buffer = this.noise;
      source.loop = true;
      source.playbackRate.value = 0.64 + hz / 4000;
      filter.frequency.value = hz;
      gain.gain.value = vol;
      source.connect(filter).connect(gain).connect(this.master);
      source.start();
    }
    const delay = ctx.createDelay(),
      feedback = ctx.createGain(),
      soft = ctx.createBiquadFilter();
    delay.delayTime.value = 0.369;
    feedback.gain.value = 0.27;
    soft.frequency.value = 1900;
    delay.connect(soft).connect(feedback);
    feedback.connect(delay);
    feedback.connect(this.master);
    this.echo = delay;
  }
  private tone(at: number, note: number, level: number, length: number, attack = 0.011, bend = 0) {
    const c = this.ctx;
    const volume = c.createGain();
    volume.gain.setValueAtTime(0.00001, at);
    volume.gain.exponentialRampToValueAtTime(level, at + attack);
    volume.gain.exponentialRampToValueAtTime(0.00001, at + length);
    volume.connect(this.master);
    volume.connect(this.echo);
    for (const [harmonic, power] of [
      [1, 1],
      [2.003, 0.24],
      [3.012, 0.084],
      [4.02, 0.051],
    ]) {
      const osc = c.createOscillator(),
        amp = c.createGain();
      osc.frequency.setValueAtTime(pitch(note) * harmonic, at);
      osc.frequency.exponentialRampToValueAtTime(pitch(note + bend) * harmonic, at + length * 0.54);
      amp.gain.setValueAtTime(power, at);
      if (harmonic > 1) amp.gain.exponentialRampToValueAtTime(0.0001, at + length * 0.67);
      osc.connect(amp).connect(volume);
      osc.start(at);
      osc.stop(at + length);
    }
  }
  private brush(at: number, hz: number, level: number, seconds: number) {
    const c = this.ctx,
      src = c.createBufferSource(),
      filter = c.createBiquadFilter(),
      env = c.createGain();
    src.buffer = this.noise;
    filter.type = "bandpass";
    filter.frequency.value = hz;
    filter.Q.value = 1.6;
    filter.frequency.exponentialRampToValueAtTime(hz * 0.65, at + seconds);
    env.gain.setValueAtTime(0.00001, at);
    env.gain.exponentialRampToValueAtTime(level, at + seconds * 0.15);
    env.gain.exponentialRampToValueAtTime(0.00001, at + seconds);
    src.connect(filter).connect(env).connect(this.master);
    src.start(at, at % 1.3, seconds);
  }
  fill(until: number) {
    while (this.start + 0.27 + this.played * 0.832 < until) {
      const i = this.played++ % 32,
        at = this.start + 0.27 + (this.played - 1) * 0.832;
      if (at < this.ctx.currentTime - 0.05) continue;
      if (i % 8 === 0) {
        this.tone(at, notes[i] - 12, 0.122, 7.98, 0.54);
        this.tone(at + 0.07, notes[i] + 7, 0.067, 6.43, 0.62);
      }
      if (i % 8 !== 7 && i !== 12 && i !== 25)
        this.tone(at, notes[i], i % 4 === 0 ? 0.104 : 0.067, 3.8, 0.013);
      if (i % 8 === 3) {
        this.tone(at + 0.45, notes[i + 1] + 12, 0.021, 1.49);
        this.tone(at + 0.64, notes[i] + 12, 0.032, 2.4);
      }
    }
  }
  play(cue: Cue, at = this.ctx.currentTime) {
    const chime = (keys: number[], gap = 0.18) =>
      keys.forEach((v, i) => {
        this.tone(at + i * gap, v, 0.095, 2.8);
      });
    switch (cue) {
      case "rustle":
        for (let i = 0; i < 10; i++)
          this.brush(
            at + 0.063 * i,
            1500 + ((i * 983) % 4600),
            0.055 + (i % 3) * 0.033,
            0.116 + (i % 3) * 0.063,
          );
        this.brush(at + 0.65, 1250, 0.091, 0.5);
        break;
      case "fox":
        chime([74, 81]);
        break;
      case "tuck":
        chime([81, 74]);
        break;
      case "call":
        this.tone(at, 76, 0.061, 0.41, 0.054, 4);
        this.tone(at + 0.29, 79, 0.064, 0.59, 0.049, -5);
        break;
      case "step":
        this.brush(at, 965, 0.19, 0.095);
        this.tone(at, 50, 0.066, 0.132, 0.007, -6);
        break;
      case "miss":
        chime([62, 57], 0.31);
        break;
      case "wings":
        this.brush(at, 670, 0.18, 1.6);
        chime([62, 69, 74, 79]);
        break;
      case "root":
        chime([69, 62, 57, 50], 0.11);
        break;
      case "bridge":
        chime([57, 62, 69, 76], 0.1);
        break;
      case "home":
        chime([50, 57, 62, 69, 76, 81, 86], 0.173);
        this.tone(at + 1.34, 74, 0.089, 6.2, 0.09);
        break;
    }
  }
}

export function audio() {
  let context: AudioContext | undefined, score: Score | undefined;
  let enabled = true;
  return {
    get enabled() {
      return enabled;
    },
    start() {
      if (!enabled || !window.AudioContext) return;
      if (!context) {
        context = new AudioContext();
        score = new Score(context);
      }
      if (context.state === "suspended") void context.resume();
    },
    reading(speaking: boolean) {
      if (score && context && enabled)
        score.master.gain.setTargetAtTime(speaking ? 0.22 : 0.63, context.currentTime, 0.075);
    },
    toggle() {
      enabled = !enabled;
      this.start();
      if (score && context)
        score.master.gain.setTargetAtTime(enabled ? 0.63 : 0, context.currentTime, 0.036);
    },
    pause(paused: boolean) {
      if (!context) return;
      if (paused) void context.suspend();
      else if (enabled) void context.resume();
    },
    cue(s: Cue) {
      if (enabled) score?.play(s);
    },
    tick() {
      if (context && enabled) score?.fill(context.currentTime + 0.32);
    },
  };
}
