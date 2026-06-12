import { describe, expect, it, vi } from "vitest";
import { Car } from "./car.js";
import { CarSpawner } from "./car-spawner.js";
import { Intersection } from "./intersection.js";
import {
  clearanceMsForLane,
  crossingMsForLane,
  MAX_CAR_LENGTH_INCHES,
  MIN_CAR_LENGTH_INCHES,
  scaleRealLengthToModel,
} from "./simulation-config.js";

const instantSpawnConfig = { minIntervalMs: 0, maxIntervalMs: 0 } as const;
const minModelLength = scaleRealLengthToModel(MIN_CAR_LENGTH_INCHES);
const maxModelLength = scaleRealLengthToModel(MAX_CAR_LENGTH_INCHES);

function allQueuedCars(intersection: Intersection) {
  return intersection.approaches.flatMap((approach) =>
    approach.lanes.flatMap((lane) => lane.queue),
  );
}

function allCrossingCars(intersection: Intersection) {
  return intersection.approaches.flatMap((approach) =>
    approach.lanes.flatMap((lane) => lane.crossings),
  );
}

describe("CarSpawner", () => {
  it("uses injected randomness and spawns cars with lengths in bounds", () => {
    const random = vi
      .fn()
      .mockReturnValueOnce(0)
      .mockReturnValueOnce(0.1)
      .mockReturnValueOnce(0.2)
      .mockReturnValueOnce(0.3)
      .mockReturnValueOnce(0);

    const spawner = new CarSpawner(instantSpawnConfig, random);
    const intersection = new Intersection();

    const events = spawner.tick(1, intersection);

    expect(random).toHaveBeenCalled();
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      length: expect.any(Number),
      crossingMs: expect.any(Number),
    });
    const cars = allQueuedCars(intersection);
    expect(cars.length).toBeGreaterThan(0);

    for (const car of cars) {
      expect(car.length).toBeGreaterThanOrEqual(minModelLength);
      expect(car.length).toBeLessThanOrEqual(maxModelLength);
    }
  });

  it("only enqueues cars and never dequeues or assigns crossings", () => {
    const intersection = new Intersection();
    const lane = intersection.approaches[0].lanes[1];
    lane.enqueue(
      new Car(99, 1, clearanceMsForLane(1, "straight"), crossingMsForLane(1, "straight")),
    );

    const random = vi
      .fn()
      .mockReturnValueOnce(0)
      .mockReturnValueOnce(0.5)
      .mockReturnValueOnce(0.5)
      .mockReturnValueOnce(0.5)
      .mockReturnValueOnce(0);

    const spawner = new CarSpawner(instantSpawnConfig, random);
    const initialQueue = allQueuedCars(intersection);
    const initialCrossings = allCrossingCars(intersection);

    spawner.tick(1, intersection);

    expect(allQueuedCars(intersection).length).toBeGreaterThanOrEqual(initialQueue.length);
    expect(allCrossingCars(intersection)).toEqual(initialCrossings);
  });

  it("produces deterministic cars for a fixed random sequence", () => {
    const sequence = [0, 0.1, 0.2, 0.3, 0, 0, 0.4, 0.5, 0.6, 0, 0, 0.7, 0.8, 0.9, 0];

    const firstIntersection = new Intersection();
    let index = 0;
    const spawnerA = new CarSpawner(instantSpawnConfig, () => sequence[index++] ?? 0.5);
    spawnerA.tick(1, firstIntersection);

    const secondIntersection = new Intersection();
    index = 0;
    const spawnerB = new CarSpawner(instantSpawnConfig, () => sequence[index++] ?? 0.5);
    spawnerB.tick(1, secondIntersection);

    const firstLengths = allQueuedCars(firstIntersection).map((car) => car.length);
    const secondLengths = allQueuedCars(secondIntersection).map((car) => car.length);

    expect(firstLengths).toEqual(secondLengths);
  });
});
