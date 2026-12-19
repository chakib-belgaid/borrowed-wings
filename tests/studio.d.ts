import type { Valley } from "../src/simulation/valley";

declare global {
  interface Window {
    spread: (
      page: number,
      state: Record<string, number>,
      over: number,
      turn: number,
      coords?: number[],
    ) => void;
    preview: (state: Partial<Valley>, view?: number[]) => unknown;
    capture: {
      fps: number;
      frames: number;
      peakStep: number;
      peakAcceleration: number;
      picture: (index: number, clean: boolean) => string;
      score: () => Promise<string>;
    };
  }
}
