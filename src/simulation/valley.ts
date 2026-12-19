import {
  arch,
  clamp,
  mix,
  range,
  land,
  inland,
  floorInFlight,
  clear,
  WIDTH,
  LENGTH,
  sq,
  center,
} from "./terrain";
export { clamp, mix, range, smooth } from "./terrain";
export type Stage = "leaf" | "maple" | "flight" | "root" | "water" | "home";
export const WEST = -5.76;
export const FOX = -3.27;
export const NEAR = 3.14;
export const FAR = 5.87;
export const GAP = 0.77;
export const SPAN = NEAR - FOX;
export type Steering = {
  x: number;
  y: number;
  z?: number;
  sprint?: boolean;
  target?: { x: number; y: number; z?: number };
};
export const NECK = 0;
export const START = WEST + 1.32;
export const LANE = 0.64;
const toward = (old: number, next: number, t: number) =>
  old + Math.atan2(Math.sin(next - old), Math.cos(next - old)) * t;
const durations = {
  leaf: 1.55,
  maple: 2.55,
  flight: 0,
  root: 2.45,
  water: 1.95,
  home: 1.9,
};
type Cue = "rustle" | "fox" | "wings" | "root" | "miss" | "call" | "bridge" | "home" | "tuck" | "step";
export class Valley {
  time = 0;
  stage: Stage = "leaf";
  elapsed = 0;
  fold = 0;
  direction: 1 | -1 | 0 = 0;
  x = START;
  z = LANE;
  vz = 0;
  heading = 0.57;
  stride = 0;
  beat = 0;
  effort = 0;
  pace = 0;
  traveled = 0;
  anchorZ = NECK;
  startZ = LANE;
  fromX = START;
  fromZ = LANE;
  foxX = FOX - 0.12;
  foxZ = LANE + 0.38;
  foxHeading = -0.39;
  foxPace = 0;
  foxStride = 0;

  explored = false;
  free = false;
  height = 0;
  vx = 0;
  vy = 0;
  anchor = WEST;
  startX = WEST;
  startY = 0;
  walk = 0;
  wonAt = -1;
  miss = 0;
  tried = false;
  called = false;
  cue: (sound: Cue) => void = () => {};
  get site(): { x: number; z: number } | null {
    if (Math.abs(this.z) < 1.86) {
      if (this.x < -3.48 && this.x > -7.46) return { x: WEST, z: NECK };
      if (this.x >= NEAR - GAP && this.x < 7.2)
        return { x: this.x < (FAR + NEAR) / 2 ? NEAR : FAR, z: NECK };
    }
    const s = this.x < center(this.z) ? -1 : 1;
    const safeX = this.x + 1.36 * s;
    if (
      inland(this.x, this.z) < 0.67 ||
      Math.abs(safeX) > WIDTH ||
      Math.abs(this.z) > LENGTH - 1 ||
      inland(safeX, this.z + LANE) < 0.47 ||
      !clear(safeX, this.z + LANE, 0.76) ||
      !clear(this.x, this.z, 2.82)
    )
      return null;
    return { x: this.x, z: this.z };
  }
  get landing() {
    return this.site?.x ?? null;
  }
  get aligned() {
    return this.anchor === NEAR && this.anchorZ === NECK;
  }
  get west() {
    return this.anchor < center(this.anchorZ);
  }
  get nearTree() {
    return sq(this.x - this.anchor) + sq(this.z - this.anchorZ) < sq(3.25);
  }
  get nearLeaf() {
    return sq(this.x - this.foxX) + sq(this.z - this.foxZ) < sq(3.14);
  }
  get onBridge() {
    return inland(this.x, this.z) < 0.23;
  }
  get restingX() {
    if (this.anchor === WEST && this.anchorZ === NECK) return START;
    if (this.anchor === FAR && this.anchorZ === NECK) return FAR - 1.42;
    return this.anchor + (this.west ? -1.36 : 1.36);
  }
  get restingZ() {
    return this.anchorZ + LANE;
  }
  get following() {
    return this.stage === "home" && this.free;
  }
  get canWalk() {
    return (
      !this.direction &&
      ((this.fold === 0 && ["leaf", "maple", "water"].includes(this.stage)) || this.stage === "home")
    );
  }
  get remote() {
    return this.stage === "leaf"
      ? !this.nearLeaf
      : this.stage === "maple" || this.stage === "water"
        ? !this.nearTree
        : false;
  }
  get bridgeOpen() {
    return this.aligned && this.bridge === 1 && this.stage === "home";
  }
  floor(x: number, z: number) {
    const u = clamp((x - FOX) / SPAN);
    return this.bridgeOpen && Math.abs(z - LANE) < 0.78 && x > FOX && x < NEAR
      ? arch(u) + 0.03
      : land(x, z);
  }
  get wings() {
    if (this.stage === "maple") return this.fold;
    if (this.stage === "flight") return 1;
    if (this.stage === "root") return 1 - this.fold;
    return 0;
  }
  get form() {
    return this.wings > 0 ? "wings" : this.bridge > 0 ? "bridge" : "maple";
  }
  get animal() {
    return this.stage === "leaf" ? this.fold : 1;
  }
  get bridge() {
    return this.stage === "water" || this.stage === "home" ? this.fold : 0;
  }
  get readyToFold() {
    return this.stage !== "flight" || this.landing !== null;
  }
  private enter(stage: Stage, fold = 0) {
    this.stage = stage;
    this.fold = fold;
    this.elapsed = 0;
    this.direction = 0;
  }
  // Each transition has one continuous crease. Resting on a partial fold is safe.
  action(reverse = false) {
    if (this.remote && this.fold === 0) {
      this.miss = 1;
      return;
    }
    if (this.stage === "maple" && this.fold === 0 && !reverse) {
      this.fromX = this.x;
      this.fromZ = this.z;
    }
    if (this.stage === "flight") {
      const site = this.site;
      const bank = site?.x ?? null;
      if (bank === null) {
        this.miss = 1;
        return;
      }
      this.anchor = bank;
      this.anchorZ = site?.z ?? NECK;
      this.startZ = this.z;
      this.vz = 0;
      this.fromX = this.restingX;
      this.fromZ = this.anchorZ + LANE;
      this.startX = this.x;
      this.startY = this.height;
      this.vx = 0;
      this.vy = 0;
      this.enter("root");
      reverse = false;
    } else if (this.stage === "home") {
      if (!this.aligned || this.onBridge || (this.free && (this.x < NEAR || this.foxX < NEAR - 0.3))) {
        this.miss = 1;
        return;
      }
      reverse = this.fold === 1 || (this.fold > 0 && reverse);
    } else if (reverse && this.fold === 0) {
      if (this.stage === "maple") {
        this.enter("leaf", 1);
      } else if (this.stage === "water") {
        this.startX = this.x;
        this.startZ = this.z;
        this.startY = Math.max(land(this.x, this.z) + 1.2, floorInFlight(this.x, this.z));
        this.fromX = this.x;
        this.fromZ = this.z;
        this.enter("root", 1);
      } else return;
    }
    if (this.stage === "water" && !this.aligned && !reverse) {
      this.tried = true;
      this.miss = 1;
      this.cue("miss");
    }
    this.direction = reverse ? -1 : 1;
    this.cue("rustle");
  }
  stop() {
    this.direction = 0;
  }
  // Scrubbing changes the hinge angle, without advancing wind, gait or the game clock.
  scrub(amount: number) {
    if (
      !amount ||
      (this.remote && this.fold === 0) ||
      this.walk > 0 ||
      this.stage === "home" ||
      this.stage === "flight" ||
      (this.stage === "water" && !this.aligned)
    )
      return;
    if (!this.fold && amount < 0) return;
    if (this.stage === "maple" && this.fold === 0) {
      this.fromX = this.x;
      this.fromZ = this.z;
    }
    this.direction = 0;
    this.fold = clamp(this.fold + amount);
    if (this.fold === 0 || this.fold === 1) this.edge(this.fold === 1);
  }
  private edge(up: boolean) {
    this.direction = 0;
    switch (this.stage) {
      case "leaf":
        if (up) {
          this.enter("maple");
          this.cue("fox");
        }
        break;
      case "maple":
        if (up) {
          this.x = this.fromX;
          this.z = this.fromZ;
          this.height = Math.max(land(this.x, this.z) + 1.18, floorInFlight(this.x, this.z));
          this.enter("flight");
          this.cue("wings");
        }
        break;
      case "root":
        if (up) {
          this.x = this.restingX;
          this.z = this.restingZ;
          this.height = land(this.x, this.z);
          if (this.west) {
            this.foxX = this.x + (inland(this.x + 1.05, this.z + 0.51) > 0.25 ? 1.05 : -0.83);
            this.foxZ = this.z + 0.51;
            this.foxHeading = -0.38;
          }
          this.enter(this.west ? "maple" : "water");
          this.cue("root");
        } else {
          this.x = this.startX;
          this.z = this.startZ;
          this.height = this.startY;
          this.enter("flight");
        }
        break;
      case "water":
        if (up) this.cue("bridge");
        break;
    }
  }
  private win() {
    this.free = false;
    this.enter("home", 1);
    this.wonAt = this.time;
    this.cue("home");
  }
  private move(dt: number, input: Steering) {
    const air = this.stage === "flight";
    const { target } = input;
    const ax = target ? clamp((target.x - this.x) * 1.46, -1, 1) : input.x;
    const az = target ? clamp(((target.z ?? LANE) - this.z) * 1.46, -1, 1) : (input.z ?? 0);
    const mag = Math.hypot(ax, az);
    const speed = ((air ? 5.37 : 3.88) * (input.sprint ? 1.67 : 1)) / Math.max(1, mag);
    const eased = 1 - Math.exp(-dt * (air ? 8.7 : 14));
    this.vx = mix(this.vx, ax * speed, eased);
    this.vz = mix(this.vz, az * speed, eased);
    const dx = this.vx * dt,
      dz = this.vz * dt;
    const x = clamp(this.x + dx, -WIDTH, WIDTH),
      z = clamp(this.z + dz, -LENGTH, LENGTH);
    if (mag > 0.04) this.heading = toward(this.heading, Math.atan2(ax, az), 1 - Math.exp(-dt * 11));
    if (air) {
      this.x = x;
      this.z = z;
      const ay = target ? clamp((target.y - this.height) * 1.7, -1, 1) : input.y;
      this.vy = mix(this.vy, ay * 3.4, eased);
      this.height = clamp(this.height + dt * this.vy, floorInFlight(x, z), 11.7);
      if (this.x > -0.6 && !this.called) {
        this.called = true;
        this.cue("call");
      }
      return;
    }
    const allowed = (u: number, v: number) => {
      if (sq(u - this.anchor) + sq(v - this.anchorZ) < 0.25 || !clear(u, v, 0.35)) return false;
      if (this.bridgeOpen && u > FOX - 0.4 && u < NEAR + 0.6 && Math.abs(v - LANE) < 0.55) return true;
      return inland(u, v) > 0.19;
    };
    const x0 = this.x,
      z0 = this.z;
    if (allowed(x, this.z)) this.x = x;
    if (allowed(this.x, z)) this.z = z;
    const travel = Math.hypot(this.x - x0, this.z - z0);
    this.stride += travel * 3.33;
    this.traveled += travel;
    if (travel > 0.0005) {
      this.explored = true;
      if (this.stage === "home") this.free = true;
      if (Math.floor(this.stride / Math.PI) !== Math.floor((this.stride - travel * 3.33) / Math.PI))
        this.cue("step");
    }
    this.height = this.floor(this.x, this.z);
  }
  private companion(dt: number) {
    if (this.stage === "water" && this.walk > 0) {
      const u = range(this.walk, 0.11, 0.93);
      this.foxX = mix(FOX - 0.19, NEAR + 0.17, u);
      this.foxZ = LANE;
      this.foxHeading = 0;
      this.foxPace = 0;
      return;
    }
    if (this.stage === "leaf") return;
    const wait = this.stage === "flight" || this.stage === "root" || this.stage === "water";
    const follows = this.following || this.stage === "maple";
    if (!wait && !follows) return;
    let x = wait ? FOX - 0.34 : this.x,
      z = wait ? LANE : this.z;
    let stop = wait ? 0.065 : 1.55;
    // Keep the fox on the same raised strip as the player on the way back.
    if (this.bridgeOpen) {
      const dir = x >= this.foxX ? 1 : -1;
      const edge = dir > 0 ? FOX : NEAR;
      if ((this.foxX - edge) * dir < 0 && (x - edge) * dir > 0 && Math.abs(this.foxZ - LANE) > 0.24) {
        x = edge - dir * 0.43;
        z = LANE;
        stop = 0.14;
      } else if (this.foxX >= FOX - 0.6 && this.foxX <= NEAR + 0.6) {
        z = LANE;
      }
    }
    if (!wait && this.stage === "maple" && !this.explored) return;
    const dx = x - this.foxX,
      dz = z - this.foxZ,
      d = Math.hypot(dx, dz);
    const pace = Math.min(1, Math.max(0, d - stop) * 3);
    const step = Math.min(d, dt * (wait ? 7 : 5.7) * pace);
    this.foxPace = mix(this.foxPace, pace, 1 - Math.exp(-10 * dt));
    if (step > 0.00001) {
      this.foxStride += step * 4.82;
      const nx = this.foxX + (step * dx) / d,
        nz = this.foxZ + (step * dz) / d;
      const across = this.bridgeOpen && Math.abs(nz - LANE) < 0.68 && nx > FOX - 0.4 && nx < NEAR + 0.4;
      this.foxZ = nz;
      this.foxX = across ? nx : nx + (nx < center(nz) ? -1 : 1) * Math.max(0, 0.29 - inland(nx, nz));
    }
    const face = wait && d < 0.23 ? -0.15 : Math.atan2(-dz, dx);
    if (pace > 0.01 || wait) this.foxHeading = toward(this.foxHeading, face, 1 - Math.exp(-dt * 7));
  }
  step(dt: number, input: Steering = { x: 0, y: 0 }) {
    this.time += dt;
    this.elapsed += dt;
    this.miss = clamp(this.miss - dt * 0.42);
    const previousStride = this.stride;
    if (this.canWalk || this.stage === "flight") this.move(dt, input);
    else {
      this.vx = 0;
      this.vz = 0;
    }
    this.pace = mix(
      this.pace,
      clamp((this.stride - previousStride) / (3.33 * Math.max(0.00001, dt) * 2.7)),
      1 - Math.exp(-dt * 15),
    );
    this.companion(dt);
    // Integrate the beat rather than rescaling wall time when the pilot climbs.
    if (this.wings > 0) {
      const exertion = this.stage === "flight" ? clamp(this.vy / 3.4, -1, 1) : 0;
      this.effort = mix(this.effort, exertion, 1 - Math.exp(-dt * 5));
      this.beat += dt * (5.34 + 1.6 * this.effort);
    } else {
      this.beat = this.effort = 0;
    }
    if (this.stage === "flight") return;
    if (this.stage === "water" && this.walk > 0 && this.direction < 0) {
      this.walk = clamp(this.walk - dt * 0.58);
      return;
    }
    if (this.direction !== 0) {
      this.fold = clamp(this.fold + (this.direction * dt) / durations[this.stage]);
      if (this.stage === "water" && !this.aligned && this.fold > 0.34) {
        this.fold = 0.34;
        this.direction = -1;
      }
      if (this.fold === 0 || this.fold === 1) this.edge(this.fold === 1);
    }
    if (this.stage === "water" && this.fold === 1 && this.direction === 0 && this.aligned) {
      const prev = Math.floor(this.walk * 16);
      this.walk = clamp(this.walk + dt / 4.55);
      if (Math.floor(this.walk * 16) > prev) this.cue("step");
      if (this.walk === 1) this.win();
    }
  }
}
