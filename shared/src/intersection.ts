import { Approach } from "./approach.js";
import type { DirectionType, LeftTurnLight, MainLight } from "./types.js";

export type ApproachSnapshot = {
  direction: DirectionType;
  mainLight: MainLight;
  leftTurnLight: LeftTurnLight;
};

export type IntersectionSnapshot = {
  phaseLabel: string;
  phaseElapsedMs: number;
  approaches: ApproachSnapshot[];
};

export class Intersection {
  readonly approaches: readonly [Approach, Approach, Approach, Approach];

  constructor() {
    this.approaches = [
      new Approach("North"),
      new Approach("South"),
      new Approach("East"),
      new Approach("West"),
    ];
  }

  snapshot(phaseLabel: string, phaseElapsedMs: number): IntersectionSnapshot {
    return {
      phaseLabel,
      phaseElapsedMs,
      approaches: this.approaches.map((approach) => ({
        direction: approach.direction,
        mainLight: approach.mainLight.state,
        leftTurnLight: approach.leftTurnLight.state,
      })),
    };
  }
}
