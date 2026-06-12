import type { Car } from "./car.js";
import {
  INTERSECTION_LENGTH_MODEL_UNITS,
  MIN_FOLLOW_SPACING_MODEL_UNITS,
} from "./simulation-config.js";

export function occupiedCrossingLength(cars: readonly Car[]): number {
  if (cars.length === 0) {
    return 0;
  }

  const carLength = cars.reduce((sum, car) => sum + car.length, 0);
  const gaps = (cars.length - 1) * MIN_FOLLOW_SPACING_MODEL_UNITS;
  return carLength + gaps;
}

export function occupiedCrossingLengthFromSizes(lengths: readonly number[]): number {
  if (lengths.length === 0) {
    return 0;
  }

  const carLength = lengths.reduce((sum, length) => sum + length, 0);
  const gaps = (lengths.length - 1) * MIN_FOLLOW_SPACING_MODEL_UNITS;
  return carLength + gaps;
}

export function canFitAnotherCarLength(
  crossingLengths: readonly number[],
  nextLength: number,
): boolean {
  const gap = crossingLengths.length > 0 ? MIN_FOLLOW_SPACING_MODEL_UNITS : 0;
  return (
    occupiedCrossingLengthFromSizes(crossingLengths) + gap + nextLength <=
    INTERSECTION_LENGTH_MODEL_UNITS
  );
}

export function canFitAnotherCar(crossing: readonly Car[], next: Car): boolean {
  return canFitAnotherCarLength(
    crossing.map((car) => car.length),
    next.length,
  );
}

export function maxCarsInIntersection(uniformCarLength: number): number {
  if (uniformCarLength <= 0) {
    return 0;
  }

  const slot = uniformCarLength + MIN_FOLLOW_SPACING_MODEL_UNITS;
  return Math.floor((INTERSECTION_LENGTH_MODEL_UNITS + MIN_FOLLOW_SPACING_MODEL_UNITS) / slot);
}
