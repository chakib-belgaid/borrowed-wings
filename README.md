# Borrowed Wings

[**Play in your browser**](https://chakibbelgaid.com/borrowed-wings/)

[![A folded fox watches the flight across the river on maple wings](public/borrowed-wings.jpg)](https://chakibbelgaid.com/borrowed-wings/)

A fox folded from a fallen leaf recognizes a lantern across the river. Follow its light through a maple valley, a floating garden and the wind towers. You have one red sheet. A new shape costs you the old one. The ink on each spread comes from the current state of the world. Watch the maple open its branches and the pagoda unfold its roofs. Press **B** to fold them back along the same creases.

## Play

Open the game in a browser with WebGL 2 and hardware acceleration. Click the cover or press **Space** to open the book, then choose **Enter the valley**. Sound starts on interaction.

For offline play, build the portable version and open `dist/Borrowed-Wings.html`. The file includes the artwork and runtime.

| Action | Controls |
| --- | --- |
| Enter the spread, fold or stop | Space or the paper action on screen. Z reverses a fold. In the valley you can also pull the glint up or down. |
| Move | WASD or arrows. Shift moves faster. On wings, E climbs and Q dives. |
| Look | Drag or use IJKL. Scroll or use + and − to zoom. R resets the view. F faces the current landmark. |
| Read | Use B or the book icon to browse. Swipe horizontally, use ← / → or press P / N to turn the illustrated pages. Space enters the page you choose. |
| Pause | Esc opens controls and can restart the current spread. M toggles sound. H hides or restores the interface. |

With the pinwheel open, turn one step at a time with **A / D** or **← / →**. Press **C** to send the fox to the brake or call it back. You can reverse a turn with the opposite key. Press **Space** with both friends on the lower tower to take the sheet back. The two towers remember where you left them.

On touchscreens use the thumb pad, the two flight arrows, or tap a destination. Drag on the background to turn the camera. The two circular arrows and the fox button operate the wind towers. The two friends stay on the page. There is no carry action.

Select **Read aloud** on an illustrated spread to hear the story. The device reads each page until you turn the voice off or mute the game. It uses an installed English voice. If the browser only offers remote voices, the story stays on screen and the button is disabled. A browser without speech synthesis hides the button. The game never needs an API key.

When the friends cross the last bridge, the book closes. **Browse pages** reopens the last illustration, keeping the puzzle states intact. You can turn back as far as the first page. **Keep exploring** returns to the last world. **Read again** opens a fresh copy at the first spread. On a completed last spread, **Finish book** brings the ending back.

The book remembers completed spreads in this browser. Page turns stop at the first unfinished spread. Once every crossing is complete, you can browse all three spreads in either direction. A new, unfinished spread unfolds eight seconds after the illustration settles. Move the pointer or hold a finger on the page to pause the countdown. It resumes after two seconds of stillness and waits for narration to finish. To enter immediately, press Space or select the entry button. Completed pages and maps you revisit during play wait for you to enter. Fold positions last until you reload or read again. Use the same browser and address or file path to keep unlocked pages. If the browser blocks local storage, the unlocks last for that session.

<details>
<summary>Three puzzle solutions</summary>

1. **The Maple Crossing**. Fold the fox and borrow the maple’s wings. Land at the first gold leaf across the water. Fold the tree along its reflection. If the span is too short, return to flight and try the narrowest crossing. Reversing while the fox is on the bridge gives it time to retrace its steps.
2. **The Floating Garden**. The raft and both riders turn with travel and pivot alongside a flower when you moor. Look for the ivory flower beside the high gate. Moor there, then fold the raft into a dam. The waterfall stops and the pond fills. Cross from the raised lotus through the gate. If you picked the wrong flower, drain the pond, cast off and sail again.
3. **The Wind Towers**. The staircase and gate turn in opposite directions. The fox can keep the stairs still, but only from the paw plate. Start with **Space** and turn clockwise once (**D**) to point the stairs at the moon. Send the fox with **C**. Once it arrives, turn clockwise three times so the far arrow points at its own moon. Call the fox back with **C**. Two more clockwise turns bring the arrows face to face. Take the sheet back with **Space**, climb the stairs, fold a bridge at the top and walk across together.

</details>

## Local development

```sh
bun install --frozen-lockfile
bun run dev --port 5187 --strictPort
```

Open [the book](http://127.0.0.1:5187/). The browser tests use the same port and a local installation of Chrome.

```sh
bun run format:check
bun run lint
bun run test
bun run build
bun run portable
bun run playtest
bunx playwright test tests/book.spec.ts tests/cover.spec.ts tests/reader.spec.ts tests/timer.spec.ts --workers=1
```

Use the `GAME_URL` environment variable to target a portable file URL for the browser tests. The narration test needs a local English voice. With the dev server running, `bunx playwright test tests/spreads.spec.ts` captures the three landscapes and the page turn. The view and capture hooks are limited to development builds.

## Demonstration

Run the dev server on port 5187. With Chrome and FFmpeg installed, render the 89.5-second demonstration at 1080p and 60 frames per second.

```sh
JOURNEY=1 CAPTURE_DIR=dist/journey bunx playwright test tests/film.spec.ts
```

The camera follows the lantern across both page turns. The same simulation takes the direct route to the ivory lotus. The film changes playback speed gradually, adds a moving trail of gold sparks and plays a continuous score with stereo chimes. The story is captioned. This version uses a camera path and lantern animation specific to the recording. The offline game keeps its interactive camera and optional device narration.

The recorder first measures the camera path, then smooths the position, orientation and focus using the same amount of time on either side of each frame. It renders up to seven instants of the 3D scene per frame to simulate a 135° shutter. Captions are drawn after the exposure. The recording test checks how far five stationary points near the focal plane travel between frames and how abruptly their motion changes.

The output directory contains `film.mp4`, the uncompressed score and review images. Set `STILLS_ONLY=1` for a frame every half second and four full-resolution stills.

## Walkthrough

With FFmpeg, Chrome and the dev server running, this command renders a 149-second walkthrough at 1080p and 24 frames per second with H.264 video and AAC audio.

```sh
CAPTURE_DIR=dist/walkthrough bunx playwright test tests/film.spec.ts
```

Set `STILLS_ONLY=1` to skip encoding. The replay in `tools/replay.ts` steers the same simulation used in the game. It checks the closed cover, all three crossings, a failed garden attempt, recovery, the fox operating the brake and the ending. The recording uses the game’s WebGL renderer with the controls hidden, adds captions and schedules the same sound cues through an offline audio context. The film shows the story as captions. Device voices are only used during interactive play.

See [art direction](ART.md) for asset provenance. The book, garden, towers and folds are procedural Three.js geometry. The renderer projects each spread from a second camera and adds ink contours, pigments, a border and folios. The same print wraps both the flat leaves and the curved page. The ground lifts in relief. Tree trunks, branches, walls and roofs move around hinge axes in the original meshes, with child panels following the crease that supports them. The walking stride uses two hinged legs, and the scarf trails in two fixed-length strips. The sky and distant peaks use an illustrated horizon.
