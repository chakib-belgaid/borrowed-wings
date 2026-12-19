import { Book, Garden, Towers } from "./simulation/spreads";
import { makeStage } from "./render/stage";
import { Valley, type Steering, clamp, NEAR, LANE } from "./simulation/valley";
import { createHud } from "./ui/hud";
import { EntryTimer } from "./ui/entry-timer";
import { reader } from "./ui/reader";
import { passages } from "./ui/story";
import { audio } from "./ui/sound";
import "./ui/game.css";

async function init() {
  const host = document.getElementById("game");
  if (!host) throw new Error("Missing game host");
  const canvas = document.createElement("canvas");
  canvas.setAttribute(
    "aria-label",
    "Walk or glide with WASD, drag to look around. E rises, Q descends. Fold with Space, reverse with Z. Escape opens the controls.",
  );
  host.append(canvas);
  const ui = createHud(host);
  const view = await makeStage(canvas);
  const sound = audio();
  const narration = reader(ui.get<HTMLButtonElement>("listen"), sound.reading);
  const entry = new EntryTimer();
  const contacts = new Set<number>();
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const progressKey = "borrowed-wings.completed";
  let completed = 0;
  try {
    completed = Number(localStorage.getItem(progressKey));
  } catch {
    /* Memory-only mode */
  }
  function story() {
    const b = new Book(completed);
    for (const g of b.pages) g.cue = sound.cue;
    return b;
  }
  let book = story(),
    game = book.pages[0];
  let marks = view.draw(game, false, false, book);
  document.getElementById("loading")?.remove();
  if (import.meta.env.DEV && location.search.includes("studio")) {
    Object.assign(window, {
      spread: (
        page: number,
        settings: Record<string, number>,
        over: number,
        turn: number,
        coords?: number[],
      ) => {
        const b = new Book();
        b.index = page;
        b.cover = 0;
        b.reveal = over;
        b.turning = Math.abs(turn);
        b.turnDir = Math.sign(turn);
        Object.assign(b.current, { time: 3 }, settings);
        view.orbit.reset();
        if (coords) {
          view.orbit.rotate(coords[0], coords[1] - view.orbit.pitch);
          view.orbit.zoom = coords[2] ?? 1;
        }
        view.draw(b.pages[0], false, false, b);
      },
      preview: (props: Partial<Valley>, coords?: number[]) => {
        view.orbit.reset();
        if (coords) {
          view.orbit.rotate(coords[0], coords[1] - view.orbit.pitch);
          view.orbit.zoom = coords[2] ?? 1;
        }
        return view.draw(Object.assign(new Valley(), props));
      },
    });
    return;
  }
  const keys = new Set<string>();
  let target: Steering["target"];
  let pointer:
    | {
        id: number;
        x: number;
        y: number;
        mode: "press" | "orbit" | "scrub";
        crease: boolean;
        stage: string;
      }
    | undefined;
  const stick = { x: 0, z: 0, id: -1 };
  const { orbit } = view;
  function compass() {
    const q = book.current;
    if (!(q instanceof Valley)) return Math.atan2(q.x - q.goal.x, q.z - q.goal.z);
    const goal =
      game.stage === "flight"
        ? [NEAR, LANE]
        : game.stage === "leaf"
          ? [game.foxX, game.foxZ]
          : [game.anchor, game.anchorZ];
    return Math.atan2(game.x - goal[0], game.z - goal[1]);
  }
  let paused = false,
    hidden = false,
    loss = false;
  let then = performance.now();
  function paint() {
    const q = book.current;
    marks = view.draw(game, motion.matches, false, book);
    if (book.atEnd && hidden) {
      hidden = false;
      ui.overlay.hidden = false;
    }
    ui.paint(book, marks.focus, orbit.moved, orbit.yaw - compass(), entry.label);
    narration.page(book.atEnd ? passages[3] : book.browsing ? passages[book.index] : "");
    Object.assign(canvas.dataset, {
      chapter: String(book.index + 1),
      stage: q.stage,
      solved: String(book.solved),
      completed: String(book.completed),
      view: book.atEnd
        ? "end"
        : book.closed
          ? "cover"
          : book.cover
            ? "binding"
            : book.ending
              ? "closing"
              : book.turnDir
                ? "turn"
                : book.browsing
                  ? "book"
                  : book.locked
                    ? "zoom"
                    : "play",
      fold: (q instanceof Valley ? q.fold : q instanceof Garden ? q.dam : q.bridge).toFixed(2),
      landing: String(game.landing),
      form: q.form,
      x: q.x.toFixed(2),
      z: q.z.toFixed(2),
      altitude: q.height.toFixed(2),
      yaw: orbit.yaw.toFixed(3),
      zoom: orbit.zoom.toFixed(2),
      fox: q.foxX.toFixed(2),
      ring: q instanceof Towers ? String(((Math.round((q.socket * 4) / Math.PI) % 8) + 8) % 8) : "",
      brake: q instanceof Towers ? q.brake.toFixed(2) : "",
      aligned: q instanceof Towers ? String(q.aligned) : "",
      angle: q instanceof Towers ? q.angle.toFixed(3) : "",
      bow: q instanceof Garden ? q.raft.heading.toFixed(3) : "",
      dock: q instanceof Garden ? String(q.dock) : "",
      waterfall: q instanceof Garden ? q.outflow.toFixed(2) : "",
    });
  }
  function update() {
    const now = performance.now();
    const elapsed = (now - then) * 0.001;
    const delta = clamp(elapsed, 0, 0.1);
    then = now;
    if (!paused && !loss && !document.hidden) {
      const on = (key: string, alt: string) => Number(keys.has(key) || keys.has(alt));
      const dx = on("ArrowRight", "KeyD") - on("ArrowLeft", "KeyA") + stick.x;
      const dz = on("ArrowDown", "KeyS") - on("ArrowUp", "KeyW") + stick.z;
      const y = on("KeyE", "PageUp") - on("KeyQ", "PageDown");
      const spin = on("KeyJ", "BracketLeft") - on("KeyL", "BracketRight");
      const tilt = on("KeyI", "Home") - on("KeyK", "End");
      const q = book.current;
      if (!book.locked && (spin || tilt)) orbit.rotate(spin * delta * 1.86, tilt * delta * 1.04);
      if (
        dx ||
        dz ||
        y ||
        book.locked ||
        (q instanceof Valley ? !q.canWalk && q.stage !== "flight" : !q.canMove)
      )
        target = undefined;
      if (target && Math.hypot(q.x - target.x, q.z - (target.z ?? q.z)) < 0.055) target = undefined;
      const input = { ...orbit.steer(dx, dz), y, sprint: !!on("ShiftLeft", "ShiftRight"), target };
      const count = Math.ceil(delta * 90);
      for (let i = 0; i < count; i++) book.step(delta / count, input);
      if (book.completed !== completed) {
        completed = book.completed;
        try {
          const previous = Number(localStorage.getItem(progressKey));
          if (!(previous > completed && previous <= 3 && Number.isInteger(previous)))
            localStorage.setItem(progressKey, String(completed));
        } catch {
          /* Storage can be disabled for standalone files. */
        }
      }
      if (book.current !== q) {
        resetInput();
        orbit.reset();
      }
      const readingTime = hidden || !document.hasFocus() ? 0 : elapsed;
      if (entry.step(book, readingTime, contacts.size > 0, narration.speaking)) overview();
      sound.tick();
      paint();
    }
    requestAnimationFrame(update);
  }
  function resetInput() {
    keys.clear();
    stick.id = -1;
    stick.x = stick.z = 0;
    ui.get("thumb").style.transform = "";
    pointer = undefined;
    target = undefined;
  }
  function pause(value: boolean) {
    if (value) narration.stop();
    paused = value;
    resetInput();
    if (value && !ui.menu.open) ui.menu.showModal();
    if (!value) ui.menu.close();
    sound.pause(value);
    then = performance.now();
  }
  function restart(all = false) {
    pause(false);
    orbit.reset();
    if (all) {
      book = story();
      book.open();
    } else {
      const fresh = story();
      if (book.index === 0) book.pages[0] = fresh.pages[0];
      if (book.index === 1) book.pages[1] = fresh.pages[1];
      if (book.index === 2) book.pages[2] = fresh.pages[2];
      book.ending = book.seenEnding = book.opening = false;
      book.cover = 0;
      book.turnDir = 0;
      book.turning = 0;
      book.overview = false;
      book.reveal = 0;
    }
    game = book.pages[0];
    hidden = false;
    ui.overlay.hidden = false;
    paint();
  }
  function overview() {
    sound.start();
    resetInput();
    book.toggle();
  }
  function turn(dir: 1 | -1) {
    sound.start();
    if (book.turn(dir)) resetInput();
  }
  function action(reverse = false) {
    sound.start();
    if (book.atEnd) {
      book.reopen(true);
      return;
    }
    if (book.overview) {
      overview();
      return;
    }
    if (book.locked) return;
    target = undefined;
    const q = book.current;
    if (!(q instanceof Valley)) {
      q.action(reverse);
      return;
    }
    if (game.direction !== 0 && !reverse) {
      game.stop();
      return;
    }
    if (
      game.stage === "water" &&
      !game.aligned &&
      (game.tried || Math.abs(game.anchorZ) > 0.01) &&
      game.fold === 0
    )
      reverse = true;
    game.action(reverse);
    target = undefined;
  }
  function mute() {
    sound.toggle();
    if (!sound.enabled) narration.mute();
    ui.sound(sound.enabled);
  }
  const click = (id: string, fn: () => void) => {
    const el = ui.get(id);
    el.addEventListener("click", () => {
      el.blur();
      if (!paused) sound.start();
      fn();
    });
  };
  for (const id of ["start", "next", "lower"]) click(id, () => action());
  click("reset", () => restart());
  click("replay", () => restart());
  click("again", () => restart(true));
  click("open", () => book.open());
  click("browse", overview);
  click("stay", () => {
    resetInput();
    book.reopen(false);
  });
  for (const id of ["atlas", "enter"]) click(id, overview);
  for (const id of ["turn", "forward", "continue"]) click(id, () => turn(1));
  click("previous", () => turn(-1));
  function wind(command: 1 | -1 | 0) {
    const q = book.current;
    if (paused || book.locked || !(q instanceof Towers) || !q.spin) return;
    sound.start();
    if (command === 0) q.callFox();
    else q.drive(command);
  }
  click("wheelLeft", () => wind(-1));
  click("wheelRight", () => wind(1));
  click("brake", () => wind(0));
  click("back", () => action(true));
  click("pause", () => pause(true));
  click("resume", () => pause(false));
  click("audio", mute);
  click("listen", () => {
    if (!sound.enabled) mute();
    narration.toggle();
  });
  window.addEventListener("pagehide", narration.stop);
  click("center", () => orbit.reset());
  function locate() {
    orbit.yaw = compass();
    orbit.pitch = 0.41;
    orbit.moved = true;
    orbit.zoom = 1;
  }
  click("bearing", locate);
  click("wander", () => {
    game.free = true;
  });
  ui.menu.addEventListener("cancel", (e) => {
    e.preventDefault();
    pause(false);
  });
  window.addEventListener("pointermove", () => entry.activity());
  window.addEventListener("pointerdown", (e) => {
    contacts.add(e.pointerId);
    entry.activity();
  });
  const lift = (e: PointerEvent) => {
    contacts.delete(e.pointerId);
    entry.activity();
  };
  window.addEventListener("pointerup", lift);
  window.addEventListener("pointercancel", lift);
  window.addEventListener("blur", () => {
    contacts.clear();
    resetInput();
  });
  document.addEventListener("visibilitychange", () => {
    resetInput();
    if (document.hidden) {
      contacts.clear();
      narration.stop();
    }
    sound.pause(document.hidden || paused);
    then = performance.now();
  });
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    loss = true;
    pause(true);
  });
  canvas.addEventListener("webglcontextrestored", () => {
    loss = false;
    view.resize();
    paint();
  });
  window.addEventListener("resize", () => {
    if (paused) {
      view.resize();
      paint();
    }
  });
  window.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    entry.activity();
    if (e.code === "Escape" && !paused) {
      e.preventDefault();
      pause(true);
      return;
    }
    if (paused) return;
    if ((e.code === "Space" || e.code === "Enter") && e.target instanceof HTMLButtonElement) return;
    if ((book.browsing || book.atEnd) && (e.code === "ArrowLeft" || e.code === "ArrowRight")) {
      e.preventDefault();
      if (!e.repeat) turn(e.code === "ArrowLeft" ? -1 : 1);
      return;
    }
    if (
      book.current instanceof Towers &&
      book.current.spin &&
      ["KeyC", "ArrowLeft", "ArrowRight", "KeyA", "KeyD"].includes(e.code)
    ) {
      e.preventDefault();
      if (!e.repeat) wind(e.code === "KeyC" ? 0 : e.code === "KeyA" || e.code === "ArrowLeft" ? -1 : 1);
      return;
    }
    keys.add(e.code);
    if (e.code.startsWith("Arrow") || e.code === "Space") e.preventDefault();
    if (e.repeat) return;
    if (e.code === "KeyB") overview();
    if (e.code === "KeyN") turn(1);
    if (e.code === "KeyP") turn(-1);
    if (e.code === "Enter" && !book.locked && book.solved && book.canAdvance) turn(1);
    else if (e.code === "Space" || e.code === "Enter") action();
    if (e.code === "KeyZ") action(true);
    if (e.code === "KeyM") mute();
    if (e.code === "KeyR") orbit.reset();
    if (e.code === "KeyF") locate();
    if (e.code === "Equal" || e.code === "Minus") orbit.dolly(e.code === "Equal" ? -0.12 : 0.12);
    if (e.code === "KeyH") {
      hidden = !hidden;
      ui.overlay.hidden = hidden;
    }
  });
  window.addEventListener("keyup", (e) => keys.delete(e.code));

  const pad = ui.get("pad");
  function stickMove(e: PointerEvent) {
    if (stick.id !== e.pointerId || paused) return;
    const rect = pad.getBoundingClientRect();
    const x = (e.clientX - rect.x - rect.width * 0.5) / (rect.width * 0.35);
    const z = (e.clientY - rect.y - rect.height * 0.5) / (rect.height * 0.35);
    const norm = Math.max(1, Math.hypot(x, z));
    stick.x = x / norm;
    stick.z = z / norm;
    ui.get("thumb").style.transform =
      `translate(${stick.x * rect.width * 0.3}px,${stick.z * rect.height * 0.3}px)`;
  }
  pad.addEventListener("pointerdown", (e) => {
    if (paused) return;
    sound.start();
    stick.id = e.pointerId;
    pad.setPointerCapture(e.pointerId);
    stickMove(e);
  });
  pad.addEventListener("pointermove", stickMove);
  pad.addEventListener("lostpointercapture", () => {
    stick.id = -1;
    stick.x = stick.z = 0;
    ui.get("thumb").style.transform = "";
  });
  for (const [id, key] of [
    ["rise", "KeyE"],
    ["dive", "KeyQ"],
  ]) {
    const button = ui.get(id);
    button.addEventListener("pointerdown", (e) => {
      if (paused) return;
      button.setPointerCapture(e.pointerId);
      keys.add(key);
    });
    button.addEventListener("lostpointercapture", () => keys.delete(key));
  }
  canvas.addEventListener(
    "wheel",
    (e) => {
      if (paused) return;
      e.preventDefault();
      orbit.dolly(clamp(e.deltaY * 0.0016, -0.21, 0.21));
    },
    { passive: false },
  );
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  let swipe: { id: number; x: number; y: number } | undefined;
  canvas.addEventListener("pointerup", (e) => {
    if (swipe?.id !== e.pointerId) return;
    const dx = e.clientX - swipe.x,
      dy = e.clientY - swipe.y;
    swipe = undefined;
    if (!paused && book.browsing && Math.abs(dx) > Math.max(46, Math.abs(dy) * 1.3))
      turn(dx < 0 ? 1 : -1);
  });
  canvas.addEventListener("lostpointercapture", (e) => {
    if (swipe?.id === e.pointerId) swipe = undefined;
  });
  canvas.addEventListener("pointerdown", (e) => {
    if (!paused && book.browsing && e.isPrimary && e.button === 0) {
      swipe = { id: e.pointerId, x: e.clientX, y: e.clientY };
      canvas.setPointerCapture(e.pointerId);
      return;
    }
    if (!paused && book.closed) {
      sound.start();
      book.open();
      return;
    }
    if (paused || pointer || book.locked) return;
    e.preventDefault();
    sound.start();
    const over =
      Math.hypot(e.clientX - marks.focus.x, e.clientY - marks.focus.y) <
      Math.min(96, canvas.clientWidth * 0.17);
    const crease =
      book.index === 0 &&
      game.stage !== "flight" &&
      game.stage !== "home" &&
      e.button === 0 &&
      (e.altKey || over);
    pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, mode: "press", stage: game.stage, crease };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    const ptr = pointer;
    if (!ptr || ptr.id !== e.pointerId || paused) return;
    const dx = e.clientX - ptr.x,
      dy = e.clientY - ptr.y;
    if (ptr.mode === "press") {
      if (Math.hypot(dx, dy) < 5) return;
      ptr.mode = ptr.crease && Math.abs(dy) > Math.abs(dx) * 1.23 ? "scrub" : "orbit";
      if (ptr.mode === "scrub") {
        sound.cue("rustle");
        target = undefined;
      }
    }
    if (ptr.mode === "orbit") {
      orbit.rotate((-dx * 5.4) / canvas.clientWidth, (dy * 2.7) / canvas.clientHeight);
    } else if (game.stage === ptr.stage) game.scrub(-dy / Math.min(190, canvas.clientHeight * 0.42));
    ptr.x = e.clientX;
    ptr.y = e.clientY;
  });
  canvas.addEventListener("pointerup", (e) => {
    const ptr = pointer;
    if (!ptr || ptr.id !== e.pointerId || paused) return;
    pointer = undefined;
    if (ptr.mode !== "press" || game.stage !== ptr.stage || e.button !== 0) return;
    const near = (p: { x: number; y: number; visible: boolean }, rad: number) =>
      p.visible && Math.hypot(e.clientX - p.x, e.clientY - p.y) < rad;
    const reach = clamp(canvas.clientWidth * 0.062, 43, 94);
    const q = book.current;
    if (!(q instanceof Valley)) {
      if (q instanceof Towers && q.spin) {
        if (near(marks.fox, reach * 0.58)) wind(0);
        return;
      }
      if (near(marks.hero, reach) || !q.canMove) {
        action();
        return;
      }
      target = view.aim(e.clientX, e.clientY, (x, z) =>
        q instanceof Garden ? q.floor() : q.floor(x, z),
      );
      return;
    }
    if (game.stage === "flight") {
      const selected = marks.leaves.find((a) => near(a.spot, reach * 0.8));
      if (selected && selected.x !== game.landing) {
        target = { x: selected.x, y: 1.55, z: LANE };
        return;
      }
      if (game.landing !== null && (near(marks.hero, reach) || near(marks.focus, reach))) {
        action();
        return;
      }
      target = view.aim(e.clientX, e.clientY);
      return;
    }
    if (game.stage !== "home" && !game.remote && (near(marks.focus, reach) || !game.canWalk)) {
      action(game.stage === "water" && game.walk > 0);
      return;
    }
    if (game.canWalk) target = view.aim(e.clientX, e.clientY);
  });
  canvas.addEventListener("lostpointercapture", () => {
    pointer = undefined;
  });
  ui.overlay.hidden = false;
  paint();
  requestAnimationFrame(update);
}
void init().catch((error) => {
  const el = document.getElementById("loading");
  if (el)
    el.textContent =
      "The book could not open. Check that WebGL 2 and hardware acceleration are available, then reload.";
  console.error(error);
});
