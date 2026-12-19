import { clamp, mix, range, smooth } from "./terrain";
import { Valley, type Steering } from "./valley";

export const titles = ["The Maple Crossing", "The Floating Garden", "The Wind Towers"];
export const folios = ["I", "II", "III"];
export const flowers = [
  { x: -5, z: 5, name: "Peach lotus" },
  { x: 9, z: 9, name: "Rose lotus" },
  { x: 12, z: -7, name: "Ivory lotus" },
];
export const jetty = { x: 16, z: -7 };
export const spillway = 21.63;
export const hub = -7;
export const rise = 5;
export const ledge = 14;
export const spanEnd = 8;
const notch = Math.PI / 4;
const dist = Math.hypot;
const idle = { x: 0, y: 0 };
type Cue = Valley["cue"];
const shortest = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));
const face = (prev: number, dir: number, dt: number) =>
  prev + shortest(dir - prev) * (1 - Math.exp(-dt * 12));

// Each chapter keeps its own footprint trail. The fox walks the route already
// traversed by the player, even around a corner at the top of the stairs.
abstract class Pair {
  time = 0;
  x = 0;
  z = 0;
  height = 0;
  heading = 0.53;
  pace = 0;
  stride = 0;
  foxX = 0;
  foxZ = 0;
  foxHeight = 0;
  foxHeading = -0.2;
  foxPace = 0;
  foxStride = 0;
  wonAt = -1;
  miss = 0;
  cue: Cue = () => {};
  private trail: { x: number; z: number }[] = [];
  get solved() {
    return this.wonAt >= 0;
  }
  abstract floor(x: number, z: number): number;
  protected clock(dt: number) {
    this.time += dt;
    this.miss = Math.max(0, this.miss - dt);
  }
  protected refuse() {
    this.cue("miss");
    this.miss = 2.3;
  }
  protected win() {
    if (!this.solved) {
      this.wonAt = this.time;
      this.cue("home");
    }
  }
  protected place(x: number, z: number, f = -1.38, d = 0.18) {
    this.x = x;
    this.z = z;
    this.foxX = x + f;
    this.foxZ = z + d;
    this.trail = [];
    this.pace = 0;
    this.foxPace = 0;
  }
  protected travel(
    dt: number,
    input: Steering,
    speed: number,
    allowed: (x: number, z: number) => boolean,
    boat = false,
  ) {
    const goal = input.target;
    const dx = goal ? (goal.x - this.x) * 1.6 : input.x;
    const dz = goal ? ((goal.z ?? this.z) - this.z) * 1.6 : (input.z ?? 0);
    const step = (dt * speed * (input.sprint ? 1.58 : 1)) / Math.max(1, dist(dx, dz));
    const a = this.x,
      b = this.z;
    if (allowed(a + step * dx, b)) this.x += step * dx;
    if (allowed(this.x, b + step * dz)) this.z += step * dz;
    const length = dist(this.x - a, this.z - b);
    if (!boat && length > 0.0001)
      this.heading = face(this.heading, Math.atan2(this.x - a, this.z - b), dt);
    this.pace = mix(this.pace, boat ? 0 : clamp(length / (dt * 2.7)), 1 - Math.exp(-dt * 13));
    if (boat) return;
    const last = this.trail.at(-1);
    if (!last || dist(this.x - last.x, this.z - last.z) > 0.105)
      this.trail.push({ x: this.x, z: this.z });
    const old = this.stride;
    this.stride += length * 3.35;
    if (Math.floor(this.stride / Math.PI) > Math.floor(old / Math.PI)) this.cue("step");
    const goalP = this.trail[0];
    const ux = goalP.x - this.foxX,
      uz = goalP.z - this.foxZ;
    const gap = dist(ux, uz);
    const walk =
      gap > 0.001 && (this.trail.length > 11 || dist(this.x - this.foxX, this.z - this.foxZ) > 1.65);
    const moved = walk ? Math.min(gap, dt * 9.5) : 0;
    this.foxPace = mix(this.foxPace, walk ? 1 : 0, 1 - Math.exp(-dt * 12));
    if (walk) {
      this.foxX += (ux * moved) / gap;
      this.foxZ += (uz * moved) / gap;
      this.foxStride += moved * 4.74;
      this.foxHeading = face(this.foxHeading, Math.atan2(-uz, ux), dt);
    }
    if (gap - moved < 0.003) this.trail.shift();
  }
}

export class Garden extends Pair {
  // 0..1 moves the two friends onto a floating pad. Only then can they
  // spend the raft on a dam. Reversing must drain the pond before launch.
  dock = -1;
  moor = 0;
  dam = 0;
  dir = 0;
  launchX = -18;
  launchZ = 5;
  launchAngle = Math.PI / 2;
  course = this.launchAngle;
  wake = 0;
  get raft() {
    const flower = flowers[this.dock];
    if (!flower) return { x: this.x, z: this.z, heading: this.heading };
    const normal = Math.atan2(this.launchX - flower.x, this.launchZ - flower.z);
    const tangent = normal + Math.PI * 0.5;
    const delta = shortest(tangent - this.launchAngle);
    const turn = Math.abs(delta) > Math.PI * 0.5 ? delta - Math.sign(delta) * Math.PI : delta;
    const slide = range(this.moor, 0.28, 0.63);
    const r = mix(dist(this.launchX - flower.x, this.launchZ - flower.z), 5.53, slide);
    return {
      x: flower.x + r * Math.sin(normal),
      z: flower.z + r * Math.cos(normal),
      heading: this.launchAngle + turn * range(this.moor, 0, 0.42),
    };
  }
  get rider() {
    if (this.moor === 1) return { x: this.x, z: this.z };
    const heading = this.raft.heading,
      offset = -0.72 * (1 - range(this.moor, 0.39, 1));
    return { x: this.x + Math.sin(heading) * offset, z: this.z + Math.cos(heading) * offset };
  }
  private passengers() {
    const { x, z, heading } = this.raft;
    const f = flowers[this.dock],
      k = range(this.moor, 0.39, 1);
    const bearing = f ? Math.atan2(f.x - x, f.z - z) : heading;
    if (f) this.place(mix(x, f.x - 0.58, k), mix(z, f.z, k));
    this.foxX = mix(x + 0.86 * Math.sin(heading), f ? f.x + 0.77 : x, k);
    this.foxZ = mix(z + 0.86 * Math.cos(heading), f ? f.z + 0.18 : z, k);
    const approach = heading + shortest(bearing - heading) * range(this.moor, 0.29, 0.55);
    this.heading = approach + shortest(Math.PI / 2 - approach) * range(this.moor, 0.87, 1);
    this.foxHeading = this.heading - Math.PI / 2;
    this.pace = this.foxPace = Math.sin(k * Math.PI);
    this.stride = k * 16;
    this.foxStride = k * 23;
  }
  constructor() {
    super();
    this.place(-18, 5);
    this.heading = this.course;
    this.passengers();
    this.height = this.foxHeight = 0.42;
  }
  get form() {
    return this.dam > 0 ? "dam" : "raft";
  }
  get stage() {
    return this.dam === 1 ? "raised" : this.dam > 0 ? "sluice" : this.dock < 0 ? "sail" : "moored";
  }
  get spillView() {
    return range(this.dam, 0.005, 0.282) * (1 - range(this.dam, 0.65, 0.99));
  }
  get barrier() {
    return range(this.dam, 0.082, 0.48);
  }
  get outflow() {
    return 1 - range(this.dam, 0.425, 0.56);
  }
  get level() {
    return 4.65 * range(this.dam, 0.56, 1);
  }
  get near() {
    let nearest = -1,
      radius = 8.19;
    for (const [i, p] of flowers.entries()) {
      const r = dist(this.x - p.x, this.z - p.z);
      if (r < radius) {
        nearest = i;
        radius = r;
      }
    }
    return nearest;
  }
  get goal() {
    return this.dam === 1 && this.dock === 2 ? { x: 21, z: jetty.z } : flowers[2];
  }
  get canMove() {
    return !this.dir && (this.dock < 0 || this.dam === 1);
  }
  get onPad() {
    const f = flowers[this.dock];
    return !!f && dist(this.x - f.x, this.z - f.z) < 3.7 && dist(this.foxX - f.x, this.foxZ - f.z) < 3.7;
  }
  floor() {
    return this.level + 0.42;
  }
  action(reverse = false) {
    if (this.dir) {
      this.dir = reverse ? -1 : -this.dir;
      this.cue("rustle");
      return;
    }
    if (this.dock < 0) {
      if (reverse || this.near < 0) {
        this.refuse();
        return;
      }
      this.dock = this.near;
      this.launchX = this.x;
      this.launchZ = this.z;
      this.launchAngle = this.heading;
    } else if (this.dam === 1) {
      if (!this.onPad) {
        this.refuse();
        return;
      }
      reverse = true;
    }
    this.dir = reverse ? -1 : 1;
    this.cue("rustle");
  }
  step(dt: number, input: Steering = idle) {
    this.clock(dt);
    if (this.dock >= 0) this.wake *= Math.exp(-dt * 8);
    if (this.dir) {
      if (this.moor < 1 || (this.dam === 0 && this.dir < 0)) {
        this.moor = clamp(this.moor + (this.dir * dt) / 1.26);
        this.passengers();
        if (this.moor === 1) {
          this.dir = 0;
          this.cue("step");
        }
        if (this.moor === 0) {
          this.course = this.launchAngle;
          this.dock = -1;
          this.dir = 0;
        }
      } else {
        this.dam = clamp(this.dam + (this.dir * dt) / 4.35);
        if (this.dam === 1 || this.dam === 0) {
          this.dir = 0;
          this.cue(this.dam === 1 ? "bridge" : "tuck");
          if (!this.dam) {
            const f = flowers[this.dock];
            this.place(f.x - 0.58, f.z, 1.35);
          }
        }
      }
    } else if (this.dock < 0) {
      const x0 = this.x,
        z0 = this.z;
      this.travel(
        dt,
        input,
        6.65,
        (x, z) =>
          Math.abs(x) < 25 &&
          Math.abs(z) < 16 &&
          !(x > 14.2 && Math.abs(z - jetty.z) < 4.5) &&
          flowers.every((p) => dist(p.x - x, p.z - z) > 7.03),
        true,
      );
      const dx = this.x - x0,
        dz = this.z - z0;
      if (dist(dx, dz) > 0.00001) this.course = Math.atan2(dx, dz);
      this.heading = face(this.heading, this.course, dt * 0.63);
      this.wake = mix(this.wake, clamp(dist(dx, dz) / (dt * 6.65)), 1 - Math.exp(-dt * 6));
      this.passengers();
    } else if (this.dam === 1) {
      const f = flowers[this.dock];
      this.travel(
        dt,
        input,
        4.35,
        (x, z) =>
          dist(f.x - x, f.z - z) < 3.69 ||
          (x > 15.44 && x < 26.2 && Math.abs(z - jetty.z) < (x > 19 ? 5 : 1.55)),
      );
      if (this.x > 20.3 && this.foxX > 17.15) this.win();
    }
    this.height = this.foxHeight = this.floor() + Math.sin(Math.PI * range(this.moor, 0.38, 1)) * 1.18;
  }
}

export const perch = -18.72;
export class Towers extends Pair {
  // Opposite rotation preserves the sum of the two bearings. Only the
  // weight of the fox at the moon can change that offset.
  angle = -3 * notch;
  socket = -2 * notch;
  wheel = 0;
  bridge = 0;
  spin = 0;
  dir = 0;
  shift = 0;
  brake = 0;
  runDir = 0;
  moves = 0;
  private increment = 0;
  private initialStair = 0;
  private initialSocket = 0;
  private startX = 0;
  private startZ = 0;
  constructor() {
    super();
    this.place(hub, 0.47);
  }
  get form() {
    return this.wheel > 0 ? "pinwheel" : this.bridge > 0 ? "bridge" : "sheet";
  }
  get stage() {
    if (this.runDir) return this.runDir > 0 ? "outward" : "recall";
    if (this.increment) return "rotating";
    if (this.spin) return this.ready ? (this.brake ? "braked" : "turning") : "winding";
    return this.bridge === 1 ? "span" : this.dir ? "pleat" : "still";
  }
  get ready() {
    return this.spin === 1 && this.wheel === 1 && !this.increment && !this.runDir;
  }
  get moon() {
    return !this.increment && Math.sin(this.angle) < -0.99999;
  }
  get stairHome() {
    return !this.increment && Math.cos(this.angle) > 0.99999;
  }
  get gateHome() {
    return !this.increment && Math.cos(this.socket) > 0.99999;
  }
  get matched() {
    return this.stairHome && this.gateHome;
  }
  get aligned() {
    return this.matched && !this.spin && !this.brake && !this.runDir;
  }
  get atHub() {
    return dist(this.x - hub, this.z) < 4.25 && dist(this.foxX - hub, this.foxZ) < 4.9;
  }
  get atLip() {
    const [u, v] = this.local(this.x, this.z);
    return u > 12 && u < 15.23 && Math.abs(v) < 1.86;
  }
  get canMove() {
    return !this.spin && !this.dir;
  }
  get goal() {
    return this.bridge === 1
      ? { x: 21, z: 0 }
      : this.aligned
        ? { x: spanEnd - 1, z: 0 }
        : { x: hub, z: 0 };
  }
  local(x: number, z: number) {
    const c = Math.cos(this.angle),
      s = Math.sin(this.angle);
    return [(x - hub) * c + z * s, z * c - (x - hub) * s];
  }
  floor(x: number, z: number) {
    if (x >= ledge - 0.03) return rise;
    const [u] = this.local(x, z);
    return rise * clamp((u - 5) / 8);
  }
  allowed(x: number, z: number) {
    if (dist(x - hub, z) < 5.05) return true;
    const [u, v] = this.local(x, z);
    if (u > 4.5 && u < 15.02 && Math.abs(v) < 1.43) return true;
    if (this.moon && dist(x - hub, z - perch) < 3.86) return true;
    if (this.bridge !== 1 || !this.aligned) return false;
    if (x > spanEnd - 0.1 && x < ledge + 1.6 && Math.abs(z) < 0.88) return true;
    return dist(x - 20, z) < 5;
  }
  drive(direction: 1 | -1) {
    if (!this.ready) return;
    this.increment = direction;
    this.initialStair = this.angle;
    this.initialSocket = this.socket;
    this.shift = 0;
    this.moves++;
    this.cue("rustle");
  }
  callFox() {
    if (this.runDir) {
      this.runDir *= -1;
    } else if (!this.ready) return;
    else if (!this.moon) {
      this.refuse();
      return;
    } else if (this.brake === 1) this.runDir = -1;
    else {
      this.startX = this.foxX;
      this.startZ = this.foxZ;
      this.runDir = 1;
    }
    this.cue("call");
  }
  action(reverse = false) {
    if (this.spin) {
      if (this.runDir || this.brake) {
        if (this.runDir !== -1) this.callFox();
        return;
      }
      if (this.increment) return;
      this.spin = this.spin === 1 ? 2 : 1;
    } else if (this.dir) {
      this.dir = reverse ? -1 : -this.dir;
    } else if (this.atHub && !this.bridge) {
      this.spin = 1;
      this.cue("wings");
    } else if (this.atLip && this.aligned && !this.bridge && !reverse) {
      this.dir = 1;
    } else if (this.bridge === 1 && this.atLip && this.foxX < spanEnd - 0.04) {
      this.dir = -1;
    } else {
      this.refuse();
      return;
    }
    this.cue("rustle");
  }
  private cross(dt: number) {
    this.brake = clamp(this.brake + (this.runDir * dt) / 2.98);
    const k = 0.57 * this.brake + 0.43 * smooth(this.brake);
    const x = mix(this.startX, hub, range(k, 0, 0.24));
    const z = mix(this.startZ, perch, k);
    const d = dist(x - this.foxX, z - this.foxZ);
    this.foxHeading = face(this.foxHeading, Math.atan2(this.foxZ - z, x - this.foxX), dt);
    this.foxX = x;
    this.foxZ = z;
    this.foxStride += d * 4.74;
    this.foxPace = range(this.brake, 0, 0.08) * range(this.brake, 1, 0.92);
    if (this.brake === 0 || this.brake === 1) {
      this.runDir = 0;
      this.cue(this.brake ? "root" : "tuck");
    }
  }
  step(dt: number, input: Steering = idle) {
    this.clock(dt);
    if (this.spin) {
      this.pace *= Math.exp(-14 * dt);
      if (!this.runDir) this.foxPace *= Math.exp(-14 * dt);
      if (this.runDir) this.cross(dt);
      else if (this.increment) {
        this.shift = clamp(this.shift + dt / 0.52);
        const delta = this.increment * notch * smooth(this.shift);
        if (!this.brake) this.angle = this.initialStair + delta;
        this.socket = this.initialSocket - delta;
        if (this.shift === 1) {
          this.angle = Math.round(this.angle / notch) * notch;
          this.socket = Math.round(this.socket / notch) * notch;
          this.increment = 0;
          this.cue(this.matched ? "bridge" : "step");
        }
      } else if (this.spin === 1) this.wheel = clamp(this.wheel + dt * 1.3);
      else {
        this.wheel = clamp(this.wheel - dt * 1.19);
        if (!this.wheel) {
          this.spin = 0;
          this.cue(this.aligned ? "bridge" : "tuck");
        }
      }
    } else if (this.dir) {
      this.bridge = clamp(this.bridge + (dt * this.dir) / 1.6);
      if (this.bridge === 0 || this.bridge === 1) {
        this.dir = 0;
        this.cue(this.bridge ? "bridge" : "tuck");
      }
    } else {
      this.travel(dt, input, 4.38, (x, z) => this.allowed(x, z));
      if (this.bridge === 1 && this.aligned && this.x > 18.3 && this.foxX > 15.3) this.win();
    }
    this.height = this.floor(this.x, this.z);
    this.foxHeight =
      this.floor(this.foxX, this.foxZ) +
      0.26 * range(this.brake, 0.81, 0.9) * (1 - range(this.brake, 0.9, 1));
  }
}

export class Book {
  pages: [Valley, Garden, Towers] = [new Valley(), new Garden(), new Towers()];
  index = 0;
  completed = 0;
  cover = 1;
  opening = false;
  ending = false;
  seenEnding = false;
  constructor(completed = 0) {
    if (Number.isInteger(completed) && completed >= 0 && completed <= 3) this.completed = completed;
  }
  get browsing() {
    return this.overview && !this.cover && !this.ending && !this.turnDir && this.reveal === 1;
  }
  get atEnd() {
    return this.ending && this.cover === 1;
  }
  get closed() {
    return this.cover === 1 && !this.opening && !this.ending;
  }
  get canFinish() {
    return this.index === 2 && this.completed === 3;
  }
  open() {
    if (!this.closed) return;
    this.opening = true;
    this.current.cue("rustle");
  }
  finish() {
    if (!this.canFinish || this.ending || this.turnDir || this.cover) return false;
    this.overview = true;
    this.ending = true;
    this.seenEnding = true;
    this.current.cue("rustle");
    return true;
  }
  reopen(browse: boolean) {
    if (!this.atEnd) return;
    this.opening = true;
    this.overview = browse;
    this.ending = false;
    this.current.cue("rustle");
  }
  overview = true;
  reveal = 1;
  turning = 0;
  turnDir = 0;
  private turnDuration = 2.98;
  clock = 0;
  get current() {
    return this.pages[this.index];
  }
  get solved() {
    return this.current instanceof Valley ? this.current.stage === "home" : this.current.solved;
  }
  get canAdvance() {
    return this.index < 2 && (this.solved || this.index < this.completed);
  }
  get locked() {
    return !!this.turnDir || !!this.cover || this.ending || this.overview || this.reveal > 0.01;
  }
  get curl() {
    return range(this.turning, 0.14, 0.81);
  }
  get pop() {
    return range(this.reveal, 0.995, 0.845);
  }
  get unfold() {
    return range(this.reveal, 0.84, 0.182);
  }
  get above() {
    return range(this.reveal, 0.594, 0.914);
  }
  // The turning leaf is the right half of the left spread on one side,
  // and the left half of the right spread on its reverse.
  get sheets() {
    const source = this.index - (this.turning >= 0.5 ? this.turnDir : 0);
    const destination = source + this.turnDir;
    if (this.curl === 0) return [source, source];
    if (this.curl === 1) return [destination, destination];
    return [Math.min(source, destination), Math.max(source, destination)];
  }
  turn(dir: 1 | -1) {
    if (this.atEnd && dir === -1) {
      this.reopen(true);
      return true;
    }
    if (this.cover || this.ending) return false;
    if (dir === 1 && this.canFinish) return this.finish();
    if (this.turnDir || (dir === 1 ? !this.canAdvance : this.index === 0)) return false;
    this.turnDuration = this.browsing ? 1.56 : 2.98;
    this.turnDir = dir;
    this.turning = 0;
    this.overview = true;
    this.current.cue("rustle");
    return true;
  }
  toggle() {
    if (this.atEnd) this.reopen(true);
    else if (this.closed) this.open();
    else if (!this.turnDir && !this.cover && !this.ending) this.overview = !this.overview;
  }
  step(dt: number, input: Steering = idle) {
    this.clock += dt;
    if (this.ending) {
      if (this.reveal < 1) this.reveal = clamp(this.reveal + dt / 3.23);
      else if (this.cover < 1) {
        this.cover = clamp(this.cover + dt / 2.06);
        if (this.cover === 1) this.current.cue("home");
      }
      return;
    }
    if (this.cover) {
      if (this.opening) {
        this.cover = clamp(this.cover - dt / 2.12);
        if (!this.cover) {
          this.opening = false;
          this.current.cue("root");
        }
      }
      return;
    }
    if (this.turnDir) {
      if (this.reveal < 1) {
        this.reveal = clamp(this.reveal + dt / 3.23);
        return;
      }
      const prev = this.turning;
      this.turning = clamp(this.turning + dt / this.turnDuration);
      this.reveal = 1;
      if (prev < 0.5 && this.turning >= 0.5) {
        this.index += this.turnDir;
        this.current.cue("rustle");
      }
      if (this.turning === 1) {
        this.turning = 0;
        this.turnDir = 0;
        this.current.cue("root");
      }
    } else {
      this.reveal = clamp(this.reveal + (this.overview ? dt / 3.23 : -dt / 4.44));
      if (!this.locked) {
        this.current.step(dt, input);
        if (this.solved) {
          this.completed = Math.max(this.completed, this.index + 1);
          const q = this.current;
          if (q instanceof Towers && !this.seenEnding && q.time - q.wonAt > 2.85) this.finish();
        }
      }
    }
  }
}
