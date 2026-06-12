import type { LaneType } from "./types.js";

export const MIN_CAR_LENGTH_INCHES = 152;
export const MAX_CAR_LENGTH_INCHES = 960;
export const INCHES_PER_MODEL_UNIT = 152;
export const MS_PER_MODEL_UNIT = 1_200;
export const CROSSING_MS = 2_500;
export const INTERSECTION_CROSSING_FEET = 100;
export const MIN_FOLLOW_SPACING_MODEL_UNITS = 0.25;
export const LEFT_TURN_CLEARANCE_MULTIPLIER = 1.1;
export const RIGHT_TURN_CLEARANCE_MULTIPLIER = 1.05;
export const STRAIGHT_EXIT_DURATION_RATIO = 0.25;
export const LEFT_TURN_EXIT_DURATION_RATIO = 0.65;
export const RIGHT_TURN_EXIT_DURATION_RATIO = 0.35;

export function scaleRealLengthToModel(inches: number): number {
  return inches / INCHES_PER_MODEL_UNIT;
}

export const INTERSECTION_LENGTH_MODEL_UNITS = scaleRealLengthToModel(
  INTERSECTION_CROSSING_FEET * 12,
);

export function crossingMsForLength(modelLength: number): number {
  void modelLength;
  return CROSSING_MS;
}

export function clearanceMsForLane(_modelLength: number, laneType: LaneType): number {
  const base = CROSSING_MS;
  if (laneType === "left") {
    return base * LEFT_TURN_CLEARANCE_MULTIPLIER;
  }
  if (laneType === "right") {
    return base * RIGHT_TURN_CLEARANCE_MULTIPLIER;
  }
  return base;
}

export function crossingMsForLane(modelLength: number, laneType: LaneType): number {
  const clearance = clearanceMsForLane(modelLength, laneType);
  const base = CROSSING_MS;
  if (laneType === "left") {
    return clearance + base * LEFT_TURN_EXIT_DURATION_RATIO;
  }
  if (laneType === "right") {
    return clearance + base * RIGHT_TURN_EXIT_DURATION_RATIO;
  }
  return clearance + base * STRAIGHT_EXIT_DURATION_RATIO;
}

export type SpawnConfig = {
  readonly minIntervalMs: number;
  readonly maxIntervalMs: number;
};

export const DEFAULT_SPAWN_CONFIG: SpawnConfig = {
  minIntervalMs: 1_000,
  maxIntervalMs: 5_000,
};
