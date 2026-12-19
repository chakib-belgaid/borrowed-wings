import { type Book, Garden, Towers, titles, folios, flowers } from "../simulation/spreads";
import { passages } from "./story";
import { WEST, NEAR } from "../simulation/valley";

const icon = (path: string) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
const soundOn = icon('<path d="M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14"/>');
const soundOff = icon('<path d="M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6"/>');
const pauseIcon = icon('<path d="M9 5v14m6-14v14" stroke-width="3"/>');
const undoIcon = icon('<path d="M4 10h10a6 6 0 1 1 0 12h-2M9 5l-5 5 5 5" transform="translate(0,-2)"/>');
const foldIcon = icon('<path d="M3 11 22 3l-7 18-4-7-8-3Zm8 3L22 3M5 18l-2 2m4 0-1 1"/>');
const leafMark = `<svg viewBox="0 0 64 58" fill="currentColor" aria-hidden="true"><path d="M31 49L9 44l9-4L1 23l15 4-5-16 13 9L32 1l7 19 14-9-5 16 15-4-17 17 10 4-23 5-1 8h-2Z"/><path d="M32 6v42L14 17l18 31 16-29-16 29L6 27l26 21 24-19" fill="none" stroke="#ffd484" stroke-width="1.1"/></svg>`;
export function createHud(host: HTMLElement) {
  host.insertAdjacentHTML(
    "beforeend",
    `
 <div id="overlay" hidden>
   <button id="open" class="primary" hidden>Open book <kbd>Space</kbd></button>
   <button id="listen" aria-pressed="false" hidden>${icon('<path d="M3 11v3m4-8v13m5-16v18m5-14v10m4-7v4"/>')}<span>Read aloud</span></button>
   <section id="library" hidden>
     <header><h2 id="kicker"></h2><p id="passage" aria-live="polite"></p></header>
     <div id="bookactions">
       <button class="quiet" id="previous" title="Previous spread (P)">‹ Previous page</button>
       <button class="primary" id="enter">
         <span><span id="enterLabel"></span><kbd>Space</kbd></span>
         <small id="countdown" role="timer" hidden></small>
       </button>
       <button class="quiet" id="forward" title="Next spread (N)">Next ›</button>
     </div>
   </section>
   <button id="atlas" title="View the book (B)" aria-label="View the book">
     ${icon('<path d="M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1v14"/>')}
     <span><small id="chapter"></small><i id="form"></i></span>
   </button>
   <div id="tools">
     <button id="center" aria-label="Reset camera" title="Reset camera (R)" hidden>${icon('<path d="M15 5h4v4M9 5H5v4m0 6v4h4m10-4v4h-4"/><circle cx="12" cy="12" r="3.25"/>')}</button>
     <button id="audio" aria-label="Mute sound" title="Mute sound (M)">${soundOn}</button>
     <button id="pause" aria-label="Pause and controls" title="Pause and controls (Esc)">${pauseIcon}</button>
   </div>
   <button id="bearing" title="Face this landmark (F)" hidden>${icon('<path fill="#f3c269" stroke="none" d="M12 1 4 22l8-5 8 5Z"/>')}<span></span></button>
   <div id="stick" hidden><div id="pad" aria-label="Move"><div id="thumb"></div></div></div>
   <div id="lift" hidden>
      <button id="rise" aria-label="Climb">${icon('<path d="m5 15 7-7 7 7"/>')}</button>
      <button id="dive" aria-label="Descend">${icon('<path d="m5 9 7 7 7-7"/>')}</button>
   </div>
   <div id="spark" aria-hidden="true"></div>
   <section id="story">
     <div class="crest">${leafMark}</div>
     <h1>Borrowed <em>Wings</em></h1>
     <button class="primary" id="start">${foldIcon} Fold the leaf <kbd>Space</kbd></button>
     <div id="help">WASD to walk · Drag to look around</div>
   </section>
   <section id="ending" hidden>
     <div class="crest">${leafMark}</div>
     <h2>Together</h2>
     <p id="closing"></p>
     <button class="primary" id="turn">Turn the page <kbd>N</kbd></button>
     <button class="quiet" id="wander">Keep exploring</button>
     <button class="quiet" id="replay">Play again</button>
     <button class="quiet" id="lower">Lower the bridge</button>
   </section>
   <section id="prompt">
     <div id="note" role="status"></div>
     <div class="actions">
       <div id="wind" hidden>
        <button id="wheelLeft" class="secondary" aria-label="Turn counterclockwise" title="Turn counterclockwise (A)">↶ <kbd>A</kbd></button>
        <button id="wheelRight" class="secondary" aria-label="Turn clockwise" title="Turn clockwise (D)">↷ <kbd>D</kbd></button>
        <button id="brake" class="secondary"><span></span><kbd>C</kbd></button>
       </div>
       <button class="primary" id="next">${foldIcon}<span></span><kbd>Space</kbd></button>


      <button class="secondary" id="back">${undoIcon}<span>Reverse</span><kbd>Z</kbd></button>
     </div>
   </section>
   <button id="continue" hidden><span>Turn page</span><kbd>N</kbd>${icon('<path d="M3 5h18v9l-6 6H3zM15 20v-6h6"/>')}</button>
   <section id="final" hidden aria-labelledby="lastTitle">
      <div class="crest">${leafMark}</div>
      <small>All three crossings complete</small>
      <h2 id="lastTitle">The <em>End</em></h2>
      <p>${passages[3]}</p>
      <div class="actions"><button id="browse" class="primary">Browse pages</button>
       <button id="stay" class="quiet">Keep exploring</button>
       <button id="again" class="quiet">Read again</button></div>
   </section>
 </div>
 <dialog id="menu" aria-label="Pause and controls">
   <div class="crest">${leafMark}</div>
   <h2>Borrowed Wings</h2>
   <p>One red sheet. One shape at a time.</p>
   <dl>
    <dt>Explore</dt><dd>Walk or glide with <b>WASD</b>, arrows or a tap on the ground. Hold <b>Shift</b> for speed.</dd>
    <dt>View</dt><dd>Drag to look around. Scroll to zoom. <b>R</b> resets the view. <b>F</b> faces your goal.</dd>
    <dt>Fold</dt><dd>Press <b>Space</b> to fold or pause, <b>Z</b> to reverse. Drag the glint up or down for a partial fold.</dd>
    <dt>Fly</dt><dd><b>E</b> climbs. <b>Q</b> dives. Restore the maple over a gold leaf with <b>Space</b>.</dd>
    <dt>Wind</dt><dd>With the pinwheel open, <b>A / D</b> turn the stairs and the far gate in opposite directions. <b>C</b> sends the fox to the moon brake or calls it back. <b>Space</b> takes back the sheet.</dd>
    <dt>Book</dt><dd>Press <b>B</b> to browse. Swipe, use <b>← / →</b> or <b>P / N</b> to turn pages. Move the pointer or touch to pause the countdown. <b>Space</b> enters now. <b>H</b> hides controls. <b>M</b> mutes sound.</dd>
   </dl>
   <div class="actions"><button id="resume" class="primary">Resume</button><button id="reset" class="quiet">Restart spread</button></div>
 </dialog>
 `,
  );
  function get<T extends HTMLElement = HTMLElement>(id: string) {
    return document.getElementById(id) as T;
  }
  const start = get("story"),
    end = get("ending"),
    prompt = get("prompt"),
    note = get("note");
  const primary = get("next"),
    secondary = get("back"),
    spark = get("spark");
  const overlay = get("overlay"),
    menu = get<HTMLDialogElement>("menu");
  const tap = matchMedia("(pointer:coarse)").matches;
  const text = (node: Element | null, value: string) => {
    if (node && node.textContent !== value) node.textContent = value;
  };
  const primaryName = primary.querySelector("span"),
    backName = secondary.querySelector("span");
  text(get("help"), tap ? "Tap to walk · Drag to look around" : "WASD to walk · Drag to look around");
  const bearing = get("bearing"),
    needle = bearing.querySelector("svg");
  const chapter = get("chapter"),
    form = get("form"),
    library = get("library"),
    atlas = get("atlas"),
    forward = get("forward"),
    previous = get("previous"),
    turn = get("continue"),
    last = get("final");
  const wind = get("wind"),
    brake = get<HTMLButtonElement>("brake");
  const arrows = ["wheelLeft", "wheelRight"].map((id) => get<HTMLButtonElement>(id));
  function paint(
    book: Book,
    where: { x: number; y: number; visible: boolean },
    moved: boolean,
    angle: number,
    countdown: string,
  ) {
    const q = book.current;
    const g = book.pages[0];
    const ready = !book.locked;
    const finish = book.atEnd;
    library.hidden = !book.browsing;
    text(get("passage"), passages[book.index]);
    get("open").hidden = !book.closed;
    last.hidden = !finish;
    atlas.hidden = !ready;
    get("reset").hidden = !!book.cover || book.ending || !!book.turnDir;
    text(chapter, `${folios[book.index]} · ${titles[book.index]}`);
    text(form, `Red ${q.form}`);
    text(
      get("kicker"),
      `${folios[book.index]}   /   ${titles[book.index]}${book.completed > book.index ? "  ·  Complete" : ""}`,
    );
    text(
      get("enterLabel"),
      q.time === 0
        ? ["Enter the valley", "Enter the garden", "Enter the towers"][book.index]
        : "Return to the page",
    );
    get("countdown").hidden = !countdown;
    text(get("countdown"), countdown);
    previous.hidden = book.index === 0;
    forward.hidden = !book.canAdvance && !book.canFinish;
    text(forward, book.canFinish ? "Finish book ›" : "Next page ›");
    get("tools").hidden = !!book.turnDir || book.ending || book.opening;
    get<HTMLButtonElement>("next").disabled = false;
    const usingWheel = q instanceof Towers && !!q.spin;
    wind.hidden = !usingWheel;
    prompt.classList.toggle("spinning", usingWheel);
    const showValleyEnd = book.index === 0 && g.stage === "home" && !g.free;
    turn.hidden = !ready || showValleyEnd || (!book.canAdvance && !book.canFinish);
    text(turn.querySelector("span"), book.canFinish ? "Finish book" : "Turn page");
    if (!ready || finish) {
      for (const el of [get("stick"), get("lift"), get("center"), start, end, prompt, spark, bearing])
        el.hidden = true;
      return;
    }
    if (q instanceof Garden || q instanceof Towers) {
      for (const el of [get("lift"), start, end, spark]) el.hidden = true;
      get("center").hidden = !moved;
      get("stick").hidden = !q.canMove;
      prompt.hidden = false;
      bearing.hidden = q.solved;
      if (needle) needle.style.transform = `rotate(${angle}rad)`;
      const garden = q instanceof Garden;
      let caption = "",
        action = "",
        back = "",
        goal = "";
      if (garden) {
        goal = "High gate";
        if (q.dir) {
          caption =
            q.moor < 1
              ? "Stepping between raft and lotus"
              : q.dir > 0
                ? q.dam < 0.56
                  ? "Closing the spillway"
                  : "The water rises"
                : q.dam < 0.56
                  ? "The waterfall flows again"
                  : "The pond drains";
          back = "Reverse";
        } else if (q.dock < 0) {
          if (q.near >= 0) action = `Moor at ${flowers[q.near].name.toLowerCase()}`;
          if (q.time < 9 || q.miss > 0 || q.near >= 0)
            caption =
              q.near < 0
                ? tap
                  ? "Steer to a lotus"
                  : "WASD to steer · Find a lotus near the high gate"
                : "The raft can become a dam.";
        } else if (!q.dam) {
          action = "Fold raft into dam";
          back = "Cast off";
          caption = "Which flower can reach the gate?";
        } else {
          if (q.onPad) back = "Drain pond";
          if (q.dock === 2) caption = "Walk through the high gate.";
          else caption = "This lotus rises too far from the gate.";
          if (q.miss) caption = "Walk back onto the flower together.";
        }
        if (q.solved) caption = "Beyond the gate, the lantern rose into the wind.";
      } else {
        goal = q.bridge ? "Far gate" : q.aligned ? "Top step" : "Pinwheel";
        if (usingWheel) {
          bearing.hidden = true;
          for (const arrow of arrows) arrow.disabled = !q.ready;
          brake.disabled = !q.runDir && (!q.ready || !q.moon);
          text(
            brake.querySelector("span"),
            q.runDir < 0 || (!q.runDir && !q.brake) ? "Send fox" : "Recall fox",
          );
          if (q.spin === 2) caption = "Reclaiming the sheet";
          else if (q.runDir)
            caption = q.runDir > 0 ? "The fox climbs to the brake." : "The gears turn together again.";
          else if (q.brake) {
            caption =
              q.moves > 9
                ? "Line the far arrow up with its moon."
                : "The fox holds the stairs. Where will the opening be after two turns?";
          } else {
            action = q.matched ? "Take the sheet" : "Reclaim";
            if (q.matched) caption = "The two arrows face each other.";
            else if (q.moon) caption = "The fox can hold the stairs here.";
            else if (q.stairHome) caption = "The stair is straight. The gate is closed.";
            else if (q.gateHome) caption = "The gate is open. The stair is off course.";
            else
              caption =
                q.moves > 5
                  ? "Aim the stairs at the blue paw."
                  : "Face the arrows toward each other. The rings turn opposite ways.";
          }
          if (q.miss) caption = "The fox needs the stairs to reach the brake.";
          get<HTMLButtonElement>("next").disabled = !q.ready;
        } else if (q.dir) back = "Reverse";
        else if (q.bridge) {
          caption = "Cross the bridge together.";
          if (q.atLip && q.foxX < 7.96) back = "Reclaim bridge";
          if (q.miss) caption = "Both friends must be back on the top step.";
        } else if (q.atLip && q.aligned) {
          action = "Fold the bridge";
          caption = "One last gap.";
        } else if (q.atHub) {
          action = "Fold a pinwheel";
          caption = q.aligned
            ? "Climb the stairs with the sheet."
            : "The stairs and the gate share one pinwheel.";
        } else
          caption = q.aligned
            ? "Walk up to the last step."
            : q.atLip && q.stairHome
              ? "The gate must face you. Return to the pinwheel."
              : "Return to the pinwheel to turn the stairs.";
        if (q.solved) caption = "";
      }
      text(bearing.querySelector("span"), goal);
      text(note, caption);
      note.hidden = !caption;
      primary.hidden = !action;
      text(primaryName, action);
      secondary.hidden = !back;
      text(backName, back);
      return;
    }
    const first = g.stage === "leaf" && g.fold === 0 && g.direction === 0 && !g.explored && !moved;
    const won = g.stage === "home" && g.elapsed > 1.3 && !g.free;
    const flight = g.stage === "flight";
    const west = flight && g.landing === WEST;
    const away = g.remote && g.fold === 0;
    const showGoal =
      away || (flight && Math.hypot(g.x - NEAR, g.z) > (moved ? 3 : 9)) || (g.following && !g.nearTree);
    bearing.hidden = !showGoal;
    if (needle && showGoal) {
      needle.style.transform = `rotate(${angle}rad)`;
      text(
        bearing.querySelector("span"),
        flight ? "The narrows" : g.stage === "leaf" ? "Fallen leaf" : "Maple",
      );
    }
    start.hidden = !first;
    end.hidden = !won;
    prompt.hidden = first || won || (g.stage === "home" && !g.free);
    get("center").hidden = !moved;
    get("stick").hidden = first || won || (!g.canWalk && !flight);
    get("lift").hidden = !flight;
    get("lower").hidden = !g.aligned;
    text(get("lower"), g.bridge > 0.5 ? "Restore maple" : "Form bridge");
    text(get("closing"), "The lantern drifted on. This time, we followed together.");
    spark.hidden =
      g.direction !== 0 ||
      !["leaf", "maple", "water"].includes(g.stage) ||
      g.walk > 0 ||
      !where.visible ||
      away ||
      (g.stage === "water" && Math.abs(g.anchorZ) > 0.01);
    spark.style.transform = `translate3d(${where.x}px,${where.y}px,0)`;
    let caption = "",
      action = "",
      back = "Reverse";
    switch (g.stage) {
      case "leaf":
        action = "Fold the leaf";
        break;
      case "maple":
        action = "Unfold the maple";
        back = "Unfold the fox";
        break;
      case "flight":
        if (g.elapsed < 6)
          caption = tap
            ? "Steer with the left pad · Arrows change height"
            : "WASD to glide · E to climb · Q to dive";
        if (g.landing !== null) {
          action = west ? "Return to shore" : "Restore the maple";
        }
        if (g.miss > 0) caption = "Glide over a leaf to land";
        break;
      case "root":
        action = "Restore the maple";
        break;
      case "water":
        action = "Fold a bridge";
        back = "Take flight";
        if (g.walk > 0 || g.fold === 1) {
          action = "";
          back = "Restore maple";
        } else if (!g.aligned && g.tried) caption = "The sheet falls short. Try the narrows.";
        else if (!g.aligned) caption = "Is the maple long enough to reach your fox?";
        break;
    }
    if (g.direction !== 0) action = "Hold the crease";
    else if (g.stage !== "flight" && g.fold > 0 && g.fold < 1) action = "Continue fold";
    if (g.fold > 0 && g.fold < 1) back = "Reverse";
    if (g.stage === "water" && g.walk > 0 && g.direction < 0) {
      action = "";
      caption = "Your fox is stepping back onto land.";
    }
    if (g.stage === "water" && g.tried && !g.aligned && g.fold === 0) {
      action = "Take flight";
      back = "";
    }
    if (flight && !west && g.landing !== null)
      caption = g.landing === NEAR ? "The narrows" : "Choose where the maple grows";
    if (g.stage === "water" && Math.abs(g.anchorZ) > 0.01 && g.fold === 0) {
      caption = "The fox is waiting at the narrows.";
      action = "Take flight";
      back = "";
    }
    if (g.stage === "maple" && g.fold === 0 && g.elapsed < 4)
      caption = tap
        ? "Use the pad to walk · Drag to look around"
        : "Walk with WASD · Drag to look around";
    if (g.following) {
      action =
        g.nearTree && g.aligned && !g.onBridge && g.x >= NEAR && g.foxX >= NEAR - 0.3
          ? g.fold > 0.5
            ? "Restore maple"
            : "Form bridge"
          : "";
      back = "";
      if (g.miss > 0) caption = "Both friends need to be clear of the bridge.";
    }
    if (away) {
      caption = g.miss > 0 ? "Move closer to the paper." : "";
      action = back = "";
    }
    if ((flight || g.canWalk) && (Math.abs(g.z) > 24.95 || Math.abs(g.x) > 16.96))
      caption = "The wind turns at the valley’s edge.";
    text(note, caption);
    note.hidden = !caption;
    primary.hidden = !action;
    text(primaryName, action);
    secondary.hidden = !back || g.stage === "flight" || (g.stage === "leaf" && g.fold === 0);
    text(backName, back);
  }
  return {
    get,
    paint,
    menu,
    overlay,
    sound(enabled: boolean) {
      const el = get("audio");
      el.innerHTML = enabled ? soundOn : soundOff;
      el.setAttribute("aria-label", enabled ? "Mute sound" : "Enable sound");
      el.title = enabled ? "Mute sound (M)" : "Enable sound (M)";
    },
  };
}
