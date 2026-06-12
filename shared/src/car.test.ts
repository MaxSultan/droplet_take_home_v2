import { describe, expect, it } from "vitest";
import { Car } from "./car.js";
import {
  clearanceMsForLane,
  crossingMsForLane,
  crossingMsForLength,
  MAX_CAR_LENGTH_INCHES,
  MIN_CAR_LENGTH_INCHES,
  scaleRealLengthToModel,
} from "./simulation-config.js";

const MIN_MODEL_LENGTH = scaleRealLengthToModel(MIN_CAR_LENGTH_INCHES);
const MAX_MODEL_LENGTH = scaleRealLengthToModel(MAX_CAR_LENGTH_INCHES);

describe("Car", () => {
  it("uses the same crossingMs regardless of length", () => {
    const shortLength = scaleRealLengthToModel(MIN_CAR_LENGTH_INCHES);
    const longLength = scaleRealLengthToModel(MAX_CAR_LENGTH_INCHES);
    const short = new Car(
      1,
      shortLength,
      clearanceMsForLane(shortLength, "straight"),
      crossingMsForLane(shortLength, "straight"),
    );
    const long = new Car(
      2,
      longLength,
      clearanceMsForLane(longLength, "straight"),
      crossingMsForLane(longLength, "straight"),
    );

    expect(short.crossingMs).toBeGreaterThan(0);
    expect(long.crossingMs).toBe(short.crossingMs);
  });

  it("maps 152in and 960in to min and max model lengths", () => {
    expect(scaleRealLengthToModel(MIN_CAR_LENGTH_INCHES)).toBe(MIN_MODEL_LENGTH);
    expect(scaleRealLengthToModel(MAX_CAR_LENGTH_INCHES)).toBe(MAX_MODEL_LENGTH);
  });

  it("maps intermediate real lengths proportionally between min and max model lengths", () => {
    const midpointIn = (MIN_CAR_LENGTH_INCHES + MAX_CAR_LENGTH_INCHES) / 2;
    const midpointModel = scaleRealLengthToModel(midpointIn);
    expect(midpointModel).toBeCloseTo((MIN_MODEL_LENGTH + MAX_MODEL_LENGTH) / 2, 5);
  });
});

describe("clearance vs crossing time", () => {
  it("uses shorter clearance than full crossing for turn lanes", () => {
    const length = MAX_MODEL_LENGTH;
    const clearance = clearanceMsForLane(length, "left");
    const crossing = crossingMsForLane(length, "left");

    expect(clearance).toBeLessThan(crossing);
    expect(clearance).toBeLessThanOrEqual(15_000);
  });

  it("extends straight crossing beyond clearance for exit travel", () => {
    const length = MIN_MODEL_LENGTH;
    const clearance = clearanceMsForLane(length, "straight");
    const crossing = crossingMsForLane(length, "straight");

    expect(clearance).toBe(crossingMsForLength(length));
    expect(crossing).toBeGreaterThan(clearance);
  });
});

describe("crossingMsForLane", () => {
  it("uses longer crossing times for turn lanes while clearance fits green", () => {
    const length = MIN_MODEL_LENGTH;
    const straight = crossingMsForLength(length);
    const maxLength = MAX_MODEL_LENGTH;

    expect(crossingMsForLane(length, "straight")).toBeGreaterThan(straight);
    expect(crossingMsForLane(length, "left")).toBeGreaterThan(
      crossingMsForLane(length, "straight"),
    );
    expect(crossingMsForLane(length, "right")).toBeGreaterThan(
      crossingMsForLane(length, "straight"),
    );
    expect(clearanceMsForLane(maxLength, "left")).toBeLessThanOrEqual(15_000);
    expect(clearanceMsForLane(maxLength, "right")).toBeLessThanOrEqual(15_000);
  });
});
