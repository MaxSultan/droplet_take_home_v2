import { describe, expect, it } from "vitest";
import { Car } from "./car.js";
import {
  clearanceMsForLane,
  crossingMsForLane,
  CROSSING_MS,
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
      clearanceMsForLane("straight"),
      crossingMsForLane("straight"),
    );
    const long = new Car(
      2,
      longLength,
      clearanceMsForLane("straight"),
      crossingMsForLane("straight"),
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
    const clearance = clearanceMsForLane("left");
    const crossing = crossingMsForLane("left");

    expect(clearance).toBeLessThan(crossing);
    expect(clearance).toBeLessThanOrEqual(15_000);
  });

  it("extends straight crossing beyond clearance for exit travel", () => {
    const clearance = clearanceMsForLane("straight");
    const crossing = crossingMsForLane("straight");

    expect(clearance).toBe(CROSSING_MS);
    expect(crossing).toBeGreaterThan(clearance);
  });
});

describe("crossingMsForLane", () => {
  it("uses longer crossing times for turn lanes while clearance fits green", () => {
    expect(crossingMsForLane("straight")).toBeGreaterThan(CROSSING_MS);
    expect(crossingMsForLane("left")).toBeGreaterThan(crossingMsForLane("straight"));
    expect(crossingMsForLane("right")).toBeGreaterThan(crossingMsForLane("straight"));
    expect(clearanceMsForLane("left")).toBeLessThanOrEqual(15_000);
    expect(clearanceMsForLane("right")).toBeLessThanOrEqual(15_000);
  });
});
