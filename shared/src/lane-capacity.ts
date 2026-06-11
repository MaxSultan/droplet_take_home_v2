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

export function canFitAnotherCar(crossing: readonly Car[], next: Car): boolean {
  const gap = crossing.length > 0 ? MIN_FOLLOW_SPACING_MODEL_UNITS : 0;
  return occupiedCrossingLength(crossing) + gap + next.length <= INTERSECTION_LENGTH_MODEL_UNITS;
}

export function maxCarsInIntersection(uniformCarLength: number): number {
  if (uniformCarLength <= 0) {
    return 0;
  }

  const slot = uniformCarLength + MIN_FOLLOW_SPACING_MODEL_UNITS;
  return Math.floor((INTERSECTION_LENGTH_MODEL_UNITS + MIN_FOLLOW_SPACING_MODEL_UNITS) / slot);
}
