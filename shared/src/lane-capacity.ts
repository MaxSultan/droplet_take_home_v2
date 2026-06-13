import {
  INTERSECTION_LENGTH_MODEL_UNITS,
  MIN_FOLLOW_SPACING_MODEL_UNITS,
} from "./simulation-config.js";

type CrossingCar = {
  readonly length: number;
  readonly crossingMs: number;
  readonly crossingElapsedMs: number;
};

/**
 * A queued car may enter the intersection once the car ahead of it in the same
 * lane has advanced far enough to leave a minimum following gap. Crossing cars
 * stream through continuously, so the intersection does not need to be clear —
 * a follower only waits for the car immediately ahead of it.
 *
 * Distance travelled is approximated against the intersection span; this is
 * intentionally conservative for very long vehicles.
 */
export function leadCarHasClearedFollowGap(lead: CrossingCar): boolean {
  if (lead.crossingMs <= 0) {
    return true;
  }
  const progress = Math.min(1, lead.crossingElapsedMs / lead.crossingMs);
  const distanceTravelled = progress * INTERSECTION_LENGTH_MODEL_UNITS;
  return distanceTravelled >= lead.length + MIN_FOLLOW_SPACING_MODEL_UNITS;
}
