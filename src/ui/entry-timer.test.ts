import { test, expect } from "bun:test";
import { Book } from "../simulation/spreads";
import { EntryTimer } from "./entry-timer";

function open(completed = 0) {
  const b = new Book(completed);
  const timer = new EntryTimer();
  b.open();
  const step = (dt: number, touching = false, speaking = false) => timer.step(b, dt, touching, speaking);
  expect(step(30)).toBeFalse();
  expect(timer.label).toBe("");
  b.step(2.2);
  expect(step(2.2)).toBeFalse();
  return { b, timer, step };
}

test("eight visible seconds start once the cover settles and pause without rounding", () => {
  const { timer, step } = open();
  expect(timer.label).toBe("Unfolds in 8s");
  expect(step(3.75)).toBeFalse();
  timer.activity();
  expect(step(1.75)).toBeFalse();
  timer.activity();
  expect(step(1.75)).toBeFalse();
  expect(timer.label).toBe("Paused · 5s left");
  expect(step(0.25)).toBeFalse();
  expect(timer.label).toBe("Unfolds in 5s");
  expect(step(4.125)).toBeFalse();
  expect(step(0.125)).toBeTrue();
});
test("a held touch freezes the clock until two seconds after release", () => {
  const { step } = open();
  step(7.5);
  expect(step(50, true)).toBeFalse();
  expect(step(2.25)).toBeFalse();
  expect(step(0.25)).toBeTrue();
});
test("a long reading can finish even after the clock runs out", () => {
  const { timer, step } = open();
  expect(step(8.5, false, true)).toBeFalse();
  expect(timer.label).toBe("Finishing narration");
  expect(step(4, false, true)).toBeFalse();
  expect(step(0)).toBeFalse();
  timer.activity();
  expect(step(1)).toBeFalse();
  expect(step(1)).toBeTrue();
});
test("only the next unread illustration starts a timer and leaving it cancels that timer", () => {
  for (const n of [1, 2, 3]) {
    const { b, timer, step } = open(n);
    for (let i = 0; i < Math.min(n, 2); i++) {
      expect(step(30)).toBeFalse();
      expect(timer.label).toBe("");
      b.turn(1);
      expect(step(10)).toBeFalse();
      b.step(2);
      expect(step(2)).toBeFalse();
    }
    if (n === 3) {
      expect(step(100)).toBeFalse();
      expect(timer.label).toBe("");
      continue;
    }
    expect(timer.label).toBe("Unfolds in 8s");
    expect(step(7)).toBeFalse();
    b.turn(-1);
    expect(step(5)).toBeFalse();
    expect(timer.label).toBe("");
    b.step(2);
    expect(step(50)).toBeFalse();
    b.turn(1);
    b.step(2);
    expect(step(2)).toBeFalse();
    expect(step(7.875)).toBeFalse();
    expect(step(0.125)).toBeTrue();
    b.toggle();
    expect(step(5)).toBeFalse();
    b.step(4.5);
    b.toggle();
    b.step(4);
    expect(b.browsing).toBeTrue();
    expect(step(30)).toBeFalse();
    expect(timer.label).toBe("");
  }
});
