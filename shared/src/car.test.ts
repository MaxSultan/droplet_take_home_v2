import { describe, expect, it } from "vitest";
import { Car } from "./car.js";
import {
  crossingMsForLength,
  MAX_CAR_LENGTH_INCHES,
  MIN_CAR_LENGTH_INCHES,
  scaleRealLengthToModel,
} from "./simulation-config.js";

const MIN_MODEL_LENGTH = scaleRealLengthToModel(MIN_CAR_LENGTH_INCHES);
const MAX_MODEL_LENGTH = scaleRealLengthToModel(MAX_CAR_LENGTH_INCHES);

describe("Car", () => {
  it("scales crossingMs linearly with length", () => {
    const shortLength = scaleRealLengthToModel(MIN_CAR_LENGTH_INCHES);
    const longLength = scaleRealLengthToModel(MAX_CAR_LENGTH_INCHES);
    const short = new Car(1, shortLength, crossingMsForLength(shortLength));
    const long = new Car(2, longLength, crossingMsForLength(longLength));

    expect(short.crossingMs).toBeGreaterThan(0);
    expect(long.crossingMs).toBeGreaterThan(short.crossingMs);

    const ratio = long.crossingMs / short.crossingMs;
    const lengthRatio = long.length / short.length;
    expect(ratio).toBeCloseTo(lengthRatio, 5);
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
