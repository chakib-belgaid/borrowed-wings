import { lantern } from "./lantern";
import { printing, lift, compression } from "./printing";
import { makeTowers } from "./towers";
import { makeGarden } from "./garden";
import { binding } from "./binding";
import { type Book, Garden, Towers, spillway } from "../simulation/spreads";
import { riverEnds } from "./riverEnds";
import { lens } from "./lens";
import * as T from "three";
import { FOX, NEAR, FAR, WEST, mix, range, smooth, type Valley } from "../simulation/valley";
import { fox } from "./fox";
import { traveler } from "./traveler";
import { maple, leafModel, leaf, sigil, foldLeaf } from "./maple";
import { loadPaper, group, type Point, TAU, random } from "./paper";
import { river, sparks } from "./river";
import { follow } from "./camera";
import { grove } from "./grove";
import { current } from "./current";
import { atmosphere, shores, ridges } from "./landscape";
import { land, arch, ground, floorInFlight } from "../simulation/terrain";

function lighting(scene: T.Scene) {
  const sun = new T.DirectionalLight(0xffedcb, 3.78);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 0.1, far: 78 });
  sun.shadow.normalBias = 0.018;
  sun.shadow.bias = -0.00015;
  sun.shadow.radius = 3;
  const rim = new T.DirectionalLight(0xfff3e7, 1.26);
  rim.position.set(1, 5, 4);
  const hem = new T.HemisphereLight(0xe0f3ff, 0xffc4a3, 1.08);
  scene.add(sun, sun.target, rim, hem);
  return (p: Point, view = 0, chapter = 0, book = 0) => {
    const radius = 14 + view * 43;
    Object.assign(sun.shadow.camera, {
      left: -radius,
      right: radius,
      top: radius,
      bottom: -radius,
      far: 78 + view * 134,
    });
    sun.shadow.camera.updateProjectionMatrix();
    sun.color.set(chapter === 2 ? 0xffbe80 : chapter === 1 ? 0xfff5dc : 0xffedcb);
    hem.color.set(chapter === 2 ? 0xa9b8ff : 0xe0f3ff);
    hem.intensity = chapter === 2 ? 1.24 : 1.08;
    sun.color.lerp(new T.Color(0xfff1de), book);
    hem.color.lerp(new T.Color(0xe0f3ff), book);
    sun.target.position.set(Math.round(p[0] * 4) / 4, 1, Math.round(p[2] * 4) / 4);
    sun.position
      .copy(sun.target.position)
      .add(new T.Vector3(-14, 23, -18).multiplyScalar(1 + view * 1.63));
  };
}
function shade(scene: T.Group) {
  const plane = new T.PlaneGeometry(2, 2);
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { amount: { value: 0.67 } },
    vertexShader: `varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float amount;varying vec2 v;void main(){gl_FragColor=vec4(.16,.056,.018,amount*pow(max(0.,1.-length(v)),1.85));}`,
  });
  const o = new T.Mesh(plane, mat);
  o.rotation.x = -Math.PI * 0.5;
  scene.add(o);
  return (x: number, y: number, z: number, r: number, a: number) => {
    o.position.set(x + 0.07, y + 0.019, z);
    o.scale.set(1.38 * r, r * 0.83, 1);
    mat.uniforms.amount.value = a;
  };
}
function pilotPos(g: Valley, t: number, beat: number): Point {
  const f = range(g.wings, 0.21, 1);
  const hover = 0.046 * Math.sin(t * 2.39) - 0.124 * Math.sin(beat - 0.52);
  if (g.stage === "root")
    return [
      mix(g.fromX, g.startX, f),
      mix(land(g.fromX, g.fromZ), g.startY + hover, f),
      mix(g.fromZ, g.startZ, f),
    ];
  if (g.stage === "maple" && g.fold > 0)
    return [
      g.fromX,
      mix(
        land(g.fromX, g.fromZ),
        Math.max(land(g.fromX, g.fromZ) + 1.18, floorInFlight(g.fromX, g.fromZ)) + hover,
        f,
      ),
      g.fromZ,
    ];
  return [g.x, g.height + f * hover, g.z];
}

// Only the development recorder can direct the camera and move the lamp
// independently of the folding scenery.
export interface FilmSurface extends HTMLCanvasElement {
  direct?: (
    camera: T.PerspectiveCamera,
    subject: T.Vector3,
    carrier: T.Group,
    mountains: T.Group,
    table: T.Group,
  ) => boolean;
}
export async function makeStage(canvas: FilmSurface) {
  const texture = await loadPaper();
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: false,
    alpha: false,
    powerPreference: "high-performance",
    preserveDrawingBuffer: import.meta.env.DEV && location.search.includes("studio"),
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene();
  const { track, trackSpread, camera, orbit, aim, project } = follow(canvas);
  const studio = import.meta.env.DEV && location.search.includes("studio");
  const shine = lighting(scene);
  const expose = lens(renderer, camera);
  const press = printing(renderer);
  const { display, table } = binding(scene, camera, press);
  const relief = group(scene),
    world = group(relief),
    mountains = group(scene);
  const carrier = import.meta.env.DEV && canvas.direct ? group(scene) : null;
  const guide = lantern(carrier ?? relief);
  const other = group(relief);
  const friends = { hero: traveler(other), pup: fox(other), feet: shade(other), paws: shade(other) };
  const second = group(other),
    third = group(other);
  const garden = makeGarden(second);
  const towers = makeTowers(third);
  const { sky, twilight } = atmosphere(scene, texture);
  ridges(mountains);
  shores(world);
  const ends = riverEnds(world);
  const clip = grove(world),
    water = current(world);
  const hero = traveler(world),
    pup = fox(world);
  const tree = maple(world),
    seed = foldLeaf(world);
  const cables = Array.from({ length: 4 }, () => {
    const l = new T.Mesh(
      new T.CylinderGeometry(0.017, 0.024, 1, 6),
      new T.MeshStandardMaterial({ color: 0x603215, flatShading: true }),
    );
    world.add(l);
    return l;
  });
  const flow = river(world, tree.leaves),
    light = sparks(world);
  const emblems = [WEST, NEAR, FAR, 0].map((x) => {
    const { o, mat } = sigil(world);
    o.position.set(x, 0.004, 0.58);
    return { x, o, mat };
  });
  const feet = shade(world),
    paws = shade(world),
    stem = shade(world),
    groundShadow = shade(world);
  const fall = leafModel();
  const rng = random(12);
  const leaves = Array.from({ length: 11 }, () => ({
    o: leaf(world, fall),
    phase: rng() * TAU,
    r: rng(),
  }));
  const focus = new T.Vector3();
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(Math.max(window.devicePixelRatio, 1.18), 2, 2048 / Math.max(w, h)));
    renderer.setSize(w, h, false);
  }
  resize();
  const watcher = new ResizeObserver(resize);
  watcher.observe(canvas);
  function draw(g: Valley, reduced = false, sequence = false, b?: Book) {
    if (b && b.reveal > 0) press.prepare(b, (n, eye) => pose(g, reduced, sequence, b, n, eye));
    return pose(g, reduced, sequence, b, b?.index ?? 0);
  }
  function pose(
    g: Valley,
    reduced: boolean,
    sequence: boolean,
    b: Book | undefined,
    chapter: number,
    eye?: T.OrthographicCamera,
  ) {
    const view = eye ? 1 : (b?.above ?? 0);
    const unfold = eye ? 1 : (b?.unfold ?? 1);
    const q = b?.pages[chapter];
    if (carrier) carrier.visible = !eye;
    guide(q ?? g, reduced ? 0 : (q ?? g).time);
    lift(relief, 1, 0, 1);
    sky.visible = !eye;
    table.visible = false;
    world.visible = chapter === 0;
    other.visible = chapter !== 0;
    second.visible = chapter === 1;
    third.visible = chapter === 2;
    const overhead = q instanceof Towers ? q.wheel : 0;
    mountains.visible = view < 0.5 && overhead < 0.94;
    mountains.position.y = -31 * range(overhead, 0.16, 0.9);
    twilight.value = chapter === 2 ? 1 : 0;
    const mist = scene.fog as T.Fog;
    mist.color.set(chapter === 2 ? 0xba898d : chapter === 1 ? 0x95c6b6 : 0x91a9ad);
    mist.near = 12 + view * 340 + (q instanceof Garden ? Math.sin(q.dam * Math.PI) * 21 : 0);
    mist.far = 72 + view * 400;
    const finish = (p: Point) => {
      if (eye) {
        lift(relief, 1, 0, compression);
        shine([0, 0, 0], 1, chapter);
        renderer.render(scene, eye);
        return;
      }
      const subject = display(b, relief, new T.Vector3(...p).add(new T.Vector3(0, 1.21, 0)));
      shine([p[0] * (1 - view), p[1], p[2] * (1 - view)], view, chapter, 1 - (b?.pop ?? 1));
      // The recorder can measure the whole camera move before exposing it.
      if (carrier && !canvas.direct?.(camera, subject, carrier, mountains, table)) return;
      expose(scene, subject);
    };
    if (q instanceof Garden || q instanceof Towers) {
      const t = reduced ? 0 : q.time;
      if (!eye) trackSpread(q, studio && !sequence);
      if (q instanceof Towers && q.wheel && !eye) {
        const lift = q.wheel * Math.max(0, camera.position.y - 5);
        mist.near += lift;
        mist.far += lift;
      }
      if (q instanceof Garden) garden(q, unfold);
      else towers(q, unfold);
      const joy = q.solved ? range(q.time - q.wonAt, 0, 1.4) : 0;
      const { hero, pup, feet, paws } = friends;
      const rider = q instanceof Garden ? q.rider : q;
      hero.root.position.set(rider.x, q.height, rider.z);
      pup.root.position.set(q.foxX, q.foxHeight + 0.045, q.foxZ);
      hero.pose(t, 0, q.heading, 1, joy, q.pace, q.stride);
      pup.pose(t, 1, 0.09, q.foxPace, q.foxStride, 1 - q.foxPace);
      pup.root.rotation.y = q.foxHeading;
      feet(rider.x, q.height, rider.z, 0.6, 0.87);
      paws(q.foxX, q.foxHeight + 0.042, q.foxZ, 0.94, 0.84);
      const cut = q instanceof Garden ? q.spillView : 0;
      finish([q.x * (1 - cut), q.height * (1 - cut), mix(q.z, spillway + 1, cut)]);
      const mark = project(new T.Vector3(rider.x, q.height + 1, rider.z));
      return { focus: mark, hero: mark, fox: project(pup.root.position), leaves: [] };
    }
    const t = reduced ? 0 : g.time;
    const beat = reduced ? 0 : g.beat;
    const p = pilotPos(g, t, beat),
      f = smooth(g.wings);
    const joy = g.stage === "home" ? range(g.elapsed, 0, 1.41) : 0;
    if (!eye) track(g, p, studio && !sequence);

    water(t);
    const viewpoint = eye?.position ?? (view > 0.66 ? new T.Vector3(0, 80, 40) : camera.position);
    ends(t, viewpoint);
    clip(viewpoint, new T.Vector3(p[0], p[1] + 1.43, p[2]), unfold);
    const bank = -(g.vx * 0.016 + g.vy * 0.015) * f + f * 0.021 * Math.sin(t * 1.84);
    hero.root.position.set(...p);
    const facing = g.explored ? g.heading : mix(g.west ? 0.59 : -0.69, 0.44, f);
    const turn = Math.atan2(Math.sin(g.heading) * 0.46, 0.74 + Math.cos(g.heading));
    const yaw = turn * f;
    const turnDelta = Math.atan2(Math.sin(facing - yaw), Math.cos(facing - yaw));
    hero.root.rotation.z = bank;
    hero.pose(t, f, yaw + turnDelta * (1 - f), 1 - f, joy, (1 - f) * g.pace, g.stride);
    const animal = g.animal;
    const crossing = g.stage === "water" && g.walk > 0;
    const walk = range(g.walk, 0.11, 0.93);
    const fx = crossing ? mix(FOX - 0.19, NEAR + 0.17, walk) : g.foxX;
    const fz = crossing ? 0.64 : g.foxZ;
    const fy = crossing ? arch(walk) + 0.074 : g.floor(fx, fz) + 0.037;
    const pace = crossing ? Math.sin(Math.PI * walk) ** 0.4 : g.foxPace;
    const sit = crossing ? 1 - range(g.walk, 0, 0.11) + range(walk, 0.92, 1) : 1 - pace;
    const look = g.stage === "flight" ? 0.28 : g.stage === "leaf" ? 0.17 : crossing ? joy * 0.17 : 0.09;
    const rising = (1 - range(animal, 0.31, 0.76)) * 0.48;
    pup.root.position.set(fx, fy + rising, fz);
    pup.pose(t, animal, look, pace, crossing ? g.walk * 36 : g.foxStride, sit);
    pup.root.rotation.y = crossing ? 0 : g.foxHeading;
    seed.pose(animal);
    seed.leaf.position.set(fx, fy + 0.125 + 0.25 * range(animal, 0, 0.47) + 0.039 * Math.sin(t * 3), fz);
    tree.pose(
      t,
      g.anchor,
      g.wings,
      p,
      bank,
      g.anchorZ,
      land(g.anchor, g.anchorZ),
      yaw,
      g.bridge,
      range(unfold, 0.1, 0.97),
      beat,
      reduced ? 0 : g.effort,
    );
    const hands = hero.hands();
    for (const [i, l] of cables.entries()) {
      const side = i < 2 ? -1 : 1,
        hand = hands[i < 2 ? 0 : 1];
      const open = range(g.wings, 0.42, 0.75);
      const spar = tree.spar(side, i % 2 === 1);
      l.scale.x = l.scale.z = open;
      const dir = spar.clone().sub(hand);
      l.visible = open > 0;
      l.position.copy(hand).lerp(spar, 0.5);
      l.scale.y = dir.length() + 0.045;
      l.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize());
    }
    const floor = g.bridgeOpen ? g.floor(p[0], p[2]) : ground(p[0], p[2]);
    feet(p[0], floor + 0.025, p[2], 0.54 + f * 0.45, (1 - range(p[1] - floor, 0.08, 1.5)) * 0.86);
    paws(fx, fy, fz, 0.81, (crossing ? 0.63 : 0.84) * animal);
    stem(g.anchor, land(g.anchor, g.anchorZ) + 0.028, g.anchorZ, 1.37, (1 - f) * (1 - g.bridge) * 0.84);
    groundShadow(fx, fy, fz, 0.59, seed.leaf.visible ? (1 - animal) * 0.54 : 0);
    flow(g, t);
    light(t, joy);
    const site = g.site;
    for (const { o, x, mat } of emblems) {
      const dynamic = x === 0;
      const active = site && (site.x === x || dynamic);
      o.visible = f > 0.04 && (!dynamic || !!(site && site.z !== 0));
      if (!o.visible) continue;
      const sx = dynamic ? (site?.x ?? 0) : x,
        sz = dynamic ? (site?.z ?? 0) : 0;
      mat.opacity = f * (active ? 1 : 0.92);
      mat.color.set(active ? 0xffdc85 : 0xc07415);
      mat.emissiveIntensity = (active ? 1.03 : 0.11) + 0.09 * Math.sin(t * 3.6);
      o.position.set(sx, land(sx, sz) + 0.182 + 0.028 * Math.sin(t * 3.7), sz + 0.63);
    }
    for (const [i, { o, phase, r }] of leaves.entries()) {
      if (i < 4 && f > 0) {
        const offset = phase + t * 1.46;
        const dir = Math.hypot(g.vx, g.vz) > 0.44 ? g.heading : Math.PI * 0.5;
        o.position.set(
          p[0] - Math.sin(dir) * (0.92 + i * 0.76),
          p[1] + 0.65 + i * 0.25 + 0.16 * Math.sin(offset),
          p[2] - Math.cos(dir) * (0.92 + i * 0.76) + 0.23 * Math.sin(offset),
        );
        o.scale.setScalar(f * (0.122 + i * 0.064));
        o.rotation.set(0.28 * Math.sin(offset), 0.43 * Math.cos(offset), Math.sin(offset) * 0.53);
      } else {
        const k = (phase / TAU + 0.074 * t) % 1;
        const side = g.anchor < 0 ? 1 : -1;
        o.position.set(
          g.anchor + (r * 4.86 - 0.65) * side + Math.sin(k * 7.9 + phase) * 0.72,
          land(g.anchor, g.anchorZ) + 4.28 - 4.9 * k,
          g.anchorZ + 1.42 - r * 1.37,
        );
        o.scale.setScalar((1 - f) * (1 - g.bridge) * (0.123 + 0.075 * r) * Math.sin(Math.PI * k));
        o.rotation.set(phase + t * 2.23, phase + t * 1.61, phase + k * 5);
      }
    }
    if (g.stage === "leaf") focus.set(fx, fy + 0.64, fz);
    else if (g.stage === "maple") focus.set(g.anchor, land(g.anchor, g.anchorZ) + 1.94, g.anchorZ);
    else if (g.stage === "flight" || g.stage === "root")
      focus.set(site?.x ?? p[0], site ? land(site.x, site.z) + 0.21 : p[1], (site?.z ?? p[2]) + 0.63);
    else if (g.stage === "water") focus.set(g.anchor - 3.13, -0.84 + g.bridge * 1.6, g.anchorZ + 1);
    else focus.set(fx, 1.4, 0.74);
    finish(p);
    return {
      focus: project(focus),
      fox: project(pup.root.position.clone().add(new T.Vector3(0, 0.71, 0))),
      hero: project(hero.root.position.clone().add(new T.Vector3(0, 1, 0))),
      leaves: emblems.slice(0, 3).map(({ x, o }) => ({ x, spot: project(o.position) })),
    };
  }
  return { draw, aim, resize, orbit };
}
