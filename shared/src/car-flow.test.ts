import { describe, expect, it } from "vitest";
import { Car } from "./car.js";
import { CarFlowController } from "./car-flow-controller.js";
import { Intersection } from "./intersection.js";
import { IntersectionController } from "./intersection-controller.js";
import { DEFAULT_PHASES } from "./phase.js";
import {
  clearanceMsForLane,
  crossingMsForLane,
  MAX_CAR_LENGTH_INCHES,
  scaleRealLengthToModel,
} from "./simulation-config.js";
import type { DirectionType, LaneType } from "./types.js";

function testCar(id: number, length = 1, laneType: LaneType = "straight") {
  return new Car(id, length, clearanceMsForLane(laneType), crossingMsForLane(laneType));
}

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
    const car = testCar(1);
    lane.enqueue(car);

    intersection.approaches[0].mainLight.updateState("red");
    flow.tick(100, intersection, 10_000);
    expect(lane.crossings).toEqual([]);
    expect(lane.queue).toHaveLength(1);

    intersection.approaches[0].mainLight.updateState("green");
    const events = flow.tick(100, intersection, 10_000);
    expect(lane.crossings).toEqual([car]);
    expect(lane.queue).toHaveLength(0);
    expect(events[0]?.carId).toBe(1);
  });

  it("does not start crossing on yellow when phase remaining is less than clearanceMs", () => {
    const intersection = new Intersection();
    const lane = northStraightLane(intersection);
    const maxLength = scaleRealLengthToModel(MAX_CAR_LENGTH_INCHES);
    const clearanceMs = clearanceMsForLane("straight");
    const car = testCar(1, maxLength);
    lane.enqueue(car);

    intersection.approaches[0].mainLight.updateState("yellow");
    flow.tick(100, intersection, clearanceMs - 1);
    expect(lane.crossings).toEqual([]);
    expect(lane.queue).toHaveLength(1);
  });

  it("can start crossing on yellow when phase remaining is at least clearanceMs", () => {
    const intersection = new Intersection();
    const lane = northStraightLane(intersection);
    const car = testCar(1);
    lane.enqueue(car);

    intersection.approaches[0].mainLight.updateState("yellow");
    flow.tick(100, intersection, car.clearanceMs);
    expect(lane.crossings).toEqual([car]);
    expect(lane.queue).toHaveLength(0);
  });

  it("allows departure when phase remaining covers clearance but not full crossing", () => {
    const intersection = new Intersection();
    const lane = northLeftLane(intersection);
    const maxLength = scaleRealLengthToModel(MAX_CAR_LENGTH_INCHES);
    const car = testCar(1, maxLength, "left");
    lane.enqueue(car);

    expect(car.clearanceMs).toBeLessThan(car.crossingMs);
    expect(car.clearanceMs).toBeLessThanOrEqual(15_000);

    intersection.approaches[0].mainLight.updateState("red");
    intersection.approaches[0].leftTurnLight.updateState("green");
    flow.tick(100, intersection, car.clearanceMs);
    expect(lane.crossings).toEqual([car]);
  });

  it("starts only one car per lane until the lead clears the follow gap", () => {
    const intersection = new Intersection();
    const lane = northStraightLane(intersection);
    const first = testCar(1);
    const second = testCar(2);
    lane.enqueue(first);
    lane.enqueue(second);

    intersection.approaches[0].mainLight.updateState("green");
    flow.tick(100, intersection, 10_000);

    expect(lane.crossings.map((car) => car.id)).toEqual([1]);
    expect(lane.queue.map((car) => car.id)).toEqual([2]);
  });

  it("lets a follower enter once the lead clears the gap, without waiting for it to exit", () => {
    const intersection = new Intersection();
    const lane = northStraightLane(intersection);
    const first = testCar(1);
    const second = testCar(2);
    lane.enqueue(first);
    lane.enqueue(second);

    intersection.approaches[0].mainLight.updateState("green");

    flow.tick(100, intersection, 10_000);
    expect(lane.crossings.map((car) => car.id)).toEqual([1]);

    // The lead has only just entered, so the follower still waits.
    flow.tick(100, intersection, 10_000);
    expect(lane.crossings.map((car) => car.id)).toEqual([1]);

    // After the lead advances past its follow gap, the follower joins it while
    // the lead is still mid-crossing (the intersection is not cleared first).
    flow.tick(1_000, intersection, 10_000);
    expect(lane.crossings.map((car) => car.id)).toEqual([1, 2]);
    expect(first.isCrossingComplete()).toBe(false);
  });

  it("waits longer behind a max-length lead car than a short one", () => {
    const intersection = new Intersection();
    const lane = northStraightLane(intersection);
    const maxLength = scaleRealLengthToModel(MAX_CAR_LENGTH_INCHES);
    const first = testCar(1, maxLength);
    const second = testCar(2);
    lane.enqueue(first);
    lane.enqueue(second);

    intersection.approaches[0].mainLight.updateState("green");
    flow.tick(100, intersection, 10_000);
    expect(lane.crossings.map((car) => car.id)).toEqual([1]);

    // Halfway through the long lead car, the follow gap still is not clear.
    flow.tick(first.crossingMs * 0.5, intersection, 10_000);
    expect(lane.crossings.map((car) => car.id)).toEqual([1]);
  });

  it("uses the left turn light for left lanes instead of the main light", () => {
    const intersection = new Intersection();
    const lane = northLeftLane(intersection);
    const car = testCar(1, 1, "left");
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

  it("allows right-turn cars on through green", () => {
    const intersection = new Intersection();
    const north = intersection.approaches.find((a) => a.direction === "North");
    const lane = north?.lanes[3];
    if (!lane) {
      throw new Error("North right lane missing");
    }

    const car = testCar(1, 1, "right");
    lane.enqueue(car);
    intersection.approaches[0].mainLight.updateState("green");
    intersection.approaches[0].leftTurnLight.updateState("red");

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
      const car = testCar(direction.charCodeAt(0));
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
      const car = testCar(1, maxLength);
      lane.enqueue(car);

      intersection.approaches[0].mainLight.updateState("yellow");
      flow.tick(100, intersection, 500);
      expect(lane.crossings).toEqual([]);
      expect(lane.queue).toHaveLength(1);
    });

    it("streams a full queue through on green without deadlocking", () => {
      const intersection = new Intersection();
      const lane = northStraightLane(intersection);
      for (let id = 1; id <= 5; id++) {
        lane.enqueue(testCar(id, 1));
      }

      intersection.approaches[0].mainLight.updateState("green");

      const startedCrossing = new Set<number>();
      for (let i = 0; i < 60; i++) {
        for (const event of flow.tick(100, intersection, 10_000)) {
          startedCrossing.add(event.carId);
        }
      }

      expect(startedCrossing.size).toBe(5);
      expect(lane.queue).toHaveLength(0);
      expect(lane.crossings).toHaveLength(0);
    });

    it("accepts enqueue during ALL_RED without starting a crossing", () => {
      const intersection = new Intersection();
      const controller = new IntersectionController(intersection, DEFAULT_PHASES);
      controller.tick(15_000);
      controller.tick(4_000);
      controller.tick(0);

      const lane = northStraightLane(intersection);
      const car = testCar(1);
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
        lane.enqueue(testCar(direction.charCodeAt(0)));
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
