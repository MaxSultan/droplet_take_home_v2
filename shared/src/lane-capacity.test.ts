import { describe, expect, it } from "vitest";
import { Car } from "./car.js";
import { leadCarHasClearedFollowGap } from "./lane-capacity.js";
import {
  clearanceMsForLane,
  crossingMsForLane,
  INTERSECTION_LENGTH_MODEL_UNITS,
  MIN_FOLLOW_SPACING_MODEL_UNITS,
  scaleRealLengthToModel,
  MAX_CAR_LENGTH_INCHES,
  MIN_CAR_LENGTH_INCHES,
} from "./simulation-config.js";

const minLength = scaleRealLengthToModel(MIN_CAR_LENGTH_INCHES);
const maxLength = scaleRealLengthToModel(MAX_CAR_LENGTH_INCHES);

function crossingCar(length: number, crossingElapsedMs: number) {
  const car = new Car(1, length, clearanceMsForLane("straight"), crossingMsForLane("straight"));
  car.crossingElapsedMs = crossingElapsedMs;
  return car;
}

describe("lane following gap", () => {
  it("blocks a follower while the lead car has barely entered", () => {
    expect(leadCarHasClearedFollowGap(crossingCar(minLength, 0))).toBe(false);
  });

  it("lets a follower in once the lead car has cleared its length plus spacing", () => {
    const lead = crossingCar(minLength, 0);
    const requiredProgress =
      (minLength + MIN_FOLLOW_SPACING_MODEL_UNITS) / INTERSECTION_LENGTH_MODEL_UNITS;
    lead.crossingElapsedMs = lead.crossingMs * (requiredProgress + 0.01);

    expect(leadCarHasClearedFollowGap(lead)).toBe(true);
  });

  it("requires a longer lead car to travel further before a follower may enter", () => {
    const longLeadHalfway = crossingCar(maxLength, crossingMsForLane("straight") * 0.5);
    const shortLeadHalfway = crossingCar(minLength, crossingMsForLane("straight") * 0.5);

    expect(leadCarHasClearedFollowGap(shortLeadHalfway)).toBe(true);
    expect(leadCarHasClearedFollowGap(longLeadHalfway)).toBe(false);
  });

  it("treats a fully crossed lead car as clear", () => {
    expect(leadCarHasClearedFollowGap(crossingCar(maxLength, crossingMsForLane("straight")))).toBe(
      true,
    );
  });
});
