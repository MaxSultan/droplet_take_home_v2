export const MIN_CAR_LENGTH_INCHES = 152;
export const MAX_CAR_LENGTH_INCHES = 960;
export const INCHES_PER_MODEL_UNIT = 152;
export const MS_PER_MODEL_UNIT = 2_000;
export const INTERSECTION_CROSSING_FEET = 100;
export const MIN_FOLLOW_SPACING_MODEL_UNITS = 0.25;

export function scaleRealLengthToModel(inches: number): number {
  return inches / INCHES_PER_MODEL_UNIT;
}

export const INTERSECTION_LENGTH_MODEL_UNITS = scaleRealLengthToModel(
  INTERSECTION_CROSSING_FEET * 12,
);

export function crossingMsForLength(modelLength: number): number {
  return modelLength * MS_PER_MODEL_UNIT;
}

export type SpawnConfig = {
  readonly minIntervalMs: number;
  readonly maxIntervalMs: number;
};

export const DEFAULT_SPAWN_CONFIG: SpawnConfig = {
  minIntervalMs: 1_000,
  maxIntervalMs: 5_000,
};
