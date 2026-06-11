import type { PhaseLights } from "./types.js";

export class Phase {
  constructor(
    readonly label: string,
    readonly durationMs: number,
    readonly lights: PhaseLights,
  ) {}
}

const allRed: PhaseLights = {
  North: { main: "red", left: "red" },
  South: { main: "red", left: "red" },
  East: { main: "red", left: "red" },
  West: { main: "red", left: "red" },
};

export const DEFAULT_PHASES: readonly Phase[] = [
  new Phase("NS_GREEN_STRAIGHT", 15_000, {
    ...allRed,
    North: { main: "green", left: "red" },
    South: { main: "green", left: "red" },
  }),
  new Phase("NS_YELLOW_STRAIGHT", 4_000, {
    ...allRed,
    North: { main: "yellow", left: "red" },
    South: { main: "yellow", left: "red" },
  }),
  new Phase("ALL_RED", 3_000, allRed),
  new Phase("NS_GREEN_LEFT", 15_000, {
    ...allRed,
    North: { main: "red", left: "green" },
    South: { main: "red", left: "green" },
  }),
  new Phase("NS_YELLOW_LEFT", 4_000, {
    ...allRed,
    North: { main: "red", left: "yellow" },
    South: { main: "red", left: "yellow" },
  }),
  new Phase("ALL_RED", 3_000, allRed),
  new Phase("EW_GREEN_STRAIGHT", 15_000, {
    ...allRed,
    East: { main: "green", left: "red" },
    West: { main: "green", left: "red" },
  }),
  new Phase("EW_YELLOW_STRAIGHT", 4_000, {
    ...allRed,
    East: { main: "yellow", left: "red" },
    West: { main: "yellow", left: "red" },
  }),
  new Phase("ALL_RED", 3_000, allRed),
  new Phase("EW_GREEN_LEFT", 15_000, {
    ...allRed,
    East: { main: "red", left: "green" },
    West: { main: "red", left: "green" },
  }),
  new Phase("EW_YELLOW_LEFT", 4_000, {
    ...allRed,
    East: { main: "red", left: "yellow" },
    West: { main: "red", left: "yellow" },
  }),
  new Phase("ALL_RED", 3_000, allRed),
];
