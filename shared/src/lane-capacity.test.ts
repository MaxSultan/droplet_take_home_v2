import { describe, expect, it } from "vitest";
import { Car } from "./car.js";
import {
  canFitAnotherCar,
  maxCarsInIntersection,
  occupiedCrossingLength,
} from "./lane-capacity.js";
import {
  INTERSECTION_LENGTH_MODEL_UNITS,
  MIN_FOLLOW_SPACING_MODEL_UNITS,
  scaleRealLengthToModel,
  MAX_CAR_LENGTH_INCHES,
  MIN_CAR_LENGTH_INCHES,
} from "./simulation-config.js";

const minLength = scaleRealLengthToModel(MIN_CAR_LENGTH_INCHES);
const maxLength = scaleRealLengthToModel(MAX_CAR_LENGTH_INCHES);

describe("lane capacity", () => {
  it("reports zero occupied length for an empty crossing", () => {
    expect(occupiedCrossingLength([])).toBe(0);
  });

  it("includes follow spacing between crossing cars", () => {
    const cars = [new Car(1, 1, 500), new Car(2, 1, 500)];
    expect(occupiedCrossingLength(cars)).toBe(2 + MIN_FOLLOW_SPACING_MODEL_UNITS);
  });

  it("computes max cars for uniform min-length vehicles", () => {
    expect(maxCarsInIntersection(minLength)).toBeGreaterThan(1);
  });

  it("allows only one max-length car in the intersection", () => {
    expect(maxCarsInIntersection(maxLength)).toBe(1);
    expect(canFitAnotherCar([], new Car(1, maxLength, 500))).toBe(true);
    expect(canFitAnotherCar([new Car(1, maxLength, 500)], new Car(2, maxLength, 500))).toBe(false);
  });

  it("allows a second min-length car when there is room and follow spacing", () => {
    const first = new Car(1, minLength, 500);
    const second = new Car(2, minLength, 500);

    expect(canFitAnotherCar([first], second)).toBe(
      minLength + MIN_FOLLOW_SPACING_MODEL_UNITS + minLength <= INTERSECTION_LENGTH_MODEL_UNITS,
    );
  });
});
