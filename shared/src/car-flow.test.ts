import { describe, expect, it } from "vitest";
import { Car } from "./car.js";
import { CarFlowController } from "./car-flow-controller.js";
import { Intersection } from "./intersection.js";
import { IntersectionController } from "./intersection-controller.js";
import { canFitAnotherCar, occupiedCrossingLength } from "./lane-capacity.js";
import { DEFAULT_PHASES } from "./phase.js";
import {
  crossingMsForLength,
  INTERSECTION_LENGTH_MODEL_UNITS,
  MAX_CAR_LENGTH_INCHES,
  scaleRealLengthToModel,
} from "./simulation-config.js";
import type { DirectionType } from "./types.js";

function northStraightLane(intersection: Intersection) {
  const north = intersection.approaches.find((a) => a.direction === "North");
  if (!north) {
    throw new Error("North approach missing");
  }
  return north.lanes[1];
}

function northLeftLane(intersection: Intersection) {
  const north = intersection.approaches.find((a) => a.direction === "North");
  if (!north) {
    throw new Error("North approach missing");
  }
  return north.lanes[0];
}

function straightLane(intersection: Intersection, direction: DirectionType) {
  const approach = intersection.approaches.find((a) => a.direction === direction);
  if (!approach) {
    throw new Error(`${direction} approach missing`);
  }
  return approach.lanes[1];
}

function phaseDuration(label: string): number {
  const phase = DEFAULT_PHASES.find((entry) => entry.label === label);
  if (!phase) {
    throw new Error(`Unknown phase: ${label}`);
  }
  return phase.durationMs;
}

describe("car flow", () => {
  const flow = new CarFlowController();

  it("blocks a car on red and allows it to cross on green", () => {
    const intersection = new Intersection();
    const lane = northStraightLane(intersection);
    const car = new Car(1, 1, 500);
    lane.enqueue(car);

    intersection.approaches[0].mainLight.updateState("red");
    flow.tick(100, intersection, 10_000);
    expect(lane.crossings).toEqual([]);
    expect(lane.queue).toHaveLength(1);

    intersection.approaches[0].mainLight.updateState("green");
    const events = flow.tick(100, intersection, 10_000);
    expect(lane.crossings).toEqual([car]);
    expect(lane.queue).toHaveLength(0);
    expect(events).toEqual([
      {
        carId: 1,
        direction: "North",
        laneIndex: 1,
        laneType: "straight",
        length: 1,
        crossingMs: 500,
      },
    ]);
  });

  it("does not start crossing on yellow when phase remaining is less than crossingMs", () => {
    const intersection = new Intersection();
    const lane = northStraightLane(intersection);
    const maxLength = scaleRealLengthToModel(MAX_CAR_LENGTH_INCHES);
    const crossingMs = crossingMsForLength(maxLength);
    const car = new Car(1, maxLength, crossingMs);
    lane.enqueue(car);

    intersection.approaches[0].mainLight.updateState("yellow");
    flow.tick(100, intersection, crossingMs - 1);
    expect(lane.crossings).toEqual([]);
    expect(lane.queue).toHaveLength(1);
  });

  it("can start crossing on yellow when phase remaining is at least crossingMs", () => {
    const intersection = new Intersection();
    const lane = northStraightLane(intersection);
    const car = new Car(1, 1, 500);
    lane.enqueue(car);

    intersection.approaches[0].mainLight.updateState("yellow");
    flow.tick(100, intersection, car.crossingMs);
    expect(lane.crossings).toEqual([car]);
    expect(lane.queue).toHaveLength(0);
  });

  it("allows multiple cars to cross when the intersection has capacity", () => {
    const intersection = new Intersection();
    const lane = northStraightLane(intersection);
    const first = new Car(1, 1, 500);
    const second = new Car(2, 1, 500);
    lane.enqueue(first);
    lane.enqueue(second);

    expect(canFitAnotherCar([first], second)).toBe(true);

    intersection.approaches[0].mainLight.updateState("green");
    flow.tick(100, intersection, 10_000);

    expect(lane.crossings.map((car) => car.id)).toEqual([1, 2]);
    expect(lane.queue).toHaveLength(0);
  });

  it("keeps the next car waiting when the intersection is at capacity", () => {
    const intersection = new Intersection();
    const lane = northStraightLane(intersection);
    const maxLength = scaleRealLengthToModel(MAX_CAR_LENGTH_INCHES);
    const crossingMs = crossingMsForLength(maxLength);
    const first = new Car(1, maxLength, crossingMs);
    const second = new Car(2, maxLength, crossingMs);
    lane.enqueue(first);
    lane.enqueue(second);

    intersection.approaches[0].mainLight.updateState("green");
    flow.tick(100, intersection, crossingMs);
    expect(lane.crossings.map((car) => car.id)).toEqual([1]);
    expect(lane.queue).toEqual([second]);

    flow.tick(crossingMs, intersection, crossingMs);
    expect(lane.crossings.map((car) => car.id)).toEqual([2]);
    expect(lane.queue).toHaveLength(0);
  });

  it("uses the left turn light for left lanes instead of the main light", () => {
    const intersection = new Intersection();
    const lane = northLeftLane(intersection);
    const car = new Car(1, 1, 500);
    lane.enqueue(car);

    intersection.approaches[0].mainLight.updateState("green");
    intersection.approaches[0].leftTurnLight.updateState("red");
    flow.tick(100, intersection, 10_000);
    expect(lane.crossings).toEqual([]);

    intersection.approaches[0].mainLight.updateState("red");
    intersection.approaches[0].leftTurnLight.updateState("green");
    flow.tick(100, intersection, 10_000);
    expect(lane.crossings).toEqual([car]);
  });

  it("allows only N/S straight lanes during NS_GREEN_STRAIGHT", () => {
    const intersection = new Intersection();
    const controller = new IntersectionController(intersection, DEFAULT_PHASES);
    controller.tick(0);

    const phaseRemaining = phaseDuration("NS_GREEN_STRAIGHT");
    const cars = new Map<DirectionType, Car>();

    for (const direction of ["North", "South", "East", "West"] as const) {
      const lane = straightLane(intersection, direction);
      const car = new Car(direction.charCodeAt(0), 1, 500);
      lane.enqueue(car);
      cars.set(direction, car);
    }

    flow.tick(100, intersection, phaseRemaining);

    expect(straightLane(intersection, "North").crossings).toEqual([cars.get("North")!]);
    expect(straightLane(intersection, "South").crossings).toEqual([cars.get("South")!]);
    expect(straightLane(intersection, "East").crossings).toEqual([]);
    expect(straightLane(intersection, "West").crossings).toEqual([]);
    expect(straightLane(intersection, "East").queue).toHaveLength(1);
    expect(straightLane(intersection, "West").queue).toHaveLength(1);
  });

  describe("edge cases", () => {
    it("blocks a max-length car on yellow when phase remaining is too short", () => {
      const intersection = new Intersection();
      const lane = northStraightLane(intersection);
      const maxLength = scaleRealLengthToModel(MAX_CAR_LENGTH_INCHES);
      const crossingMs = crossingMsForLength(maxLength);
      const car = new Car(1, maxLength, crossingMs);
      lane.enqueue(car);

      intersection.approaches[0].mainLight.updateState("yellow");
      flow.tick(100, intersection, 500);
      expect(lane.crossings).toEqual([]);
      expect(lane.queue).toHaveLength(1);
    });

    it("never exceeds intersection capacity in a lane", () => {
      const intersection = new Intersection();
      const lane = northStraightLane(intersection);
      for (let id = 1; id <= 5; id++) {
        lane.enqueue(new Car(id, 1, 1_000));
      }

      intersection.approaches[0].mainLight.updateState("green");

      for (let i = 0; i < 30; i++) {
        flow.tick(100, intersection, 10_000);
        expect(occupiedCrossingLength(lane.crossings)).toBeLessThanOrEqual(
          INTERSECTION_LENGTH_MODEL_UNITS,
        );

        const next = lane.queue[0];
        if (next !== undefined) {
          expect(canFitAnotherCar(lane.crossings, next)).toBe(false);
        }
      }
    });

    it("accepts enqueue during ALL_RED without starting a crossing", () => {
      const intersection = new Intersection();
      const controller = new IntersectionController(intersection, DEFAULT_PHASES);
      controller.tick(15_000);
      controller.tick(4_000);
      controller.tick(0);

      const lane = northStraightLane(intersection);
      const car = new Car(1, 1, 500);
      lane.enqueue(car);

      flow.tick(100, intersection, phaseDuration("ALL_RED"));
      expect(lane.crossings).toEqual([]);
      expect(lane.queue).toEqual([car]);
    });

    it("blocks E/W straight lanes while N/S straight phase is active", () => {
      const intersection = new Intersection();
      const controller = new IntersectionController(intersection, DEFAULT_PHASES);
      controller.tick(0);

      for (const direction of ["East", "West"] as const) {
        const lane = straightLane(intersection, direction);
        lane.enqueue(new Car(direction.charCodeAt(0), 1, 500));
      }

      flow.tick(100, intersection, phaseDuration("NS_GREEN_STRAIGHT"));

      for (const direction of ["East", "West"] as const) {
        const lane = straightLane(intersection, direction);
        expect(lane.crossings).toEqual([]);
        expect(lane.queue).toHaveLength(1);
      }
    });
  });
});
