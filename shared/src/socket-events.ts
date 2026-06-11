import type { DirectionType, LaneType } from "./types.js";

export type CarLaneRef = {
  direction: DirectionType;
  laneIndex: number;
  laneType: LaneType;
};

export type CarEnqueuedEvent = CarLaneRef & {
  carId: number;
  length: number;
  crossingMs: number;
};

export type CarCrossingEvent = CarLaneRef & {
  carId: number;
  length: number;
  crossingMs: number;
};
