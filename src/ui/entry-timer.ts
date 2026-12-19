import type { Book } from "../simulation/spreads";

const readingSeconds = 8;
const stillSeconds = 2;

// The illustration gets a full reading interval after the last frame of the
// turn. Returning from a world to look at its map never pulls you back in.
export class EntryTimer {
  private remaining: number | undefined;
  private hold = 0;

  activity() {
    if (this.remaining !== undefined) this.hold = stillSeconds;
  }

  get label() {
    if (this.remaining === undefined) return "";
    const seconds = Math.ceil(this.remaining);
    if (this.hold) return seconds ? `Paused · ${seconds}s left` : "Paused";
    return seconds ? `Unfolds in ${seconds}s` : "Finishing narration";
  }

  step(book: Book, elapsed: number, touching: boolean, narrating: boolean) {
    if (!book.browsing || book.index !== book.completed || book.current.time > 0) {
      this.remaining = undefined;
      this.hold = 0;
      return false;
    }
    if (this.remaining === undefined) {
      this.remaining = readingSeconds;
      elapsed = 0;
    }
    if (touching) {
      this.activity();
      return false;
    }
    if (!elapsed) return false;
    const paused = Math.min(this.hold, elapsed);
    this.hold -= paused;
    this.remaining = Math.max(0, this.remaining - (elapsed - paused));
    return this.hold === 0 && this.remaining === 0 && !narrating;
  }
}
