import { Approach } from "./approach.js";
import type { CarSnapshot } from "./car.js";
import type { DirectionType, LaneType, LeftTurnLight, MainLight } from "./types.js";

export type LaneSnapshot = {
  type: LaneType;
  queue: CarSnapshot[];
  crossings: CarSnapshot[];
};

export type ApproachSnapshot = {
  direction: DirectionType;
  mainLight: MainLight;
  leftTurnLight: LeftTurnLight;
  lanes: LaneSnapshot[];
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
        lanes: approach.lanes.map((lane) => ({
          type: lane.type,
          queue: lane.queue.map((car) => car.toSnapshot()),
          crossings: lane.crossings.map((car) => car.toSnapshot()),
        })),
      })),
    };
  }
}
