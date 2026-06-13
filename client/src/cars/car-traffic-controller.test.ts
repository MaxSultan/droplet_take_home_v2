import { describe, expect, it, vi } from "vitest";

vi.mock("pixi.js", () => {
  class Container {
    children: unknown[] = [];
    position = { set: () => {} };
    rotation = 0;
    addChild(child: unknown): void {
      this.children.push(child);
    }
    removeChild(child: unknown): void {
      const index = this.children.indexOf(child);
      if (index >= 0) {
        this.children.splice(index, 1);
      }
    }
    destroy(): void {}
  }
  class Graphics {
    clear(): this {
      return this;
    }
    rect(): this {
      return this;
    }
    circle(): this {
      return this;
    }
    roundRect(): this {
      return this;
    }
    moveTo(): this {
      return this;
    }
    lineTo(): this {
      return this;
    }
    closePath(): this {
      return this;
    }
    fill(): this {
      return this;
    }
  }
  return { Container, Graphics };
});

import type {
  CarCrossingEvent,
  CarEnqueuedEvent,
  CarSnapshot,
  DirectionType,
  IntersectionSnapshot,
} from "@traffic/shared";
import { LANE_TYPE_SEQUENCE } from "@traffic/shared";
import { CarTrafficController } from "./car-traffic-controller.js";
import { CAR_ENTERING_MS, CAR_EXITING_MS } from "../constants.js";

const DIRECTIONS: readonly DirectionType[] = ["North", "South", "East", "West"];

function carSnapshot(id: number, crossingElapsedMs = 0): CarSnapshot {
  return { id, length: 1, crossingMs: 2_500, crossingElapsedMs };
}

type LaneOverride = {
  direction: DirectionType;
  laneIndex: number;
  queue?: CarSnapshot[];
  crossings?: CarSnapshot[];
};

function buildSnapshot(override?: LaneOverride): IntersectionSnapshot {
  const approaches = DIRECTIONS.map((direction) => ({
    direction,
    mainLight: "green" as const,
    leftTurnLight: "red" as const,
    lanes: LANE_TYPE_SEQUENCE.map((type) => ({
      type,
      queue: [] as CarSnapshot[],
      crossings: [] as CarSnapshot[],
    })),
  }));

  if (override) {
    const approach = approaches.find((candidate) => candidate.direction === override.direction);
    const lane = approach?.lanes[override.laneIndex];
    if (lane) {
      approach!.lanes[override.laneIndex] = {
        type: lane.type,
        queue: override.queue ?? [],
        crossings: override.crossings ?? [],
      };
    }
  }

  return { phaseLabel: "NS_GREEN_STRAIGHT", phaseElapsedMs: 0, approaches };
}

function enqueuedEvent(
  carId: number,
  direction: DirectionType,
  laneIndex: number,
): CarEnqueuedEvent {
  return { carId, direction, laneIndex, laneType: "straight", length: 1, crossingMs: 2_500 };
}

function crossingEvent(
  carId: number,
  direction: DirectionType,
  laneIndex: number,
): CarCrossingEvent {
  return { carId, direction, laneIndex, laneType: "straight", length: 1, crossingMs: 2_500 };
}

describe("CarTrafficController reconciliation", () => {
  it("tracks an enqueued car before any snapshot confirms it", () => {
    const controller = new CarTrafficController();
    controller.onEnqueued(enqueuedEvent(1, "North", 1));

    expect(controller.trackedCarIds()).toContain(1);
    expect(controller.container.children).toHaveLength(1);
  });

  it("does not double-track a car enqueued twice", () => {
    const controller = new CarTrafficController();
    controller.onEnqueued(enqueuedEvent(1, "North", 1));
    controller.onEnqueued(enqueuedEvent(1, "North", 1));

    expect(controller.trackedCarIds()).toEqual([1]);
    expect(controller.container.children).toHaveLength(1);
  });

  it("ignores a crossing event for an unknown car", () => {
    const controller = new CarTrafficController();
    expect(() => controller.onCrossing(crossingEvent(99, "North", 1))).not.toThrow();
    expect(controller.trackedCarIds()).not.toContain(99);
  });

  it("drops an entering car that finishes entering but never appears in a snapshot", () => {
    const controller = new CarTrafficController();
    controller.onEnqueued(enqueuedEvent(1, "North", 1));

    controller.tick(CAR_ENTERING_MS, buildSnapshot());
    controller.syncSnapshot(buildSnapshot());

    expect(controller.trackedCarIds()).not.toContain(1);
  });

  it("keeps a queued car that the snapshot confirms", () => {
    const controller = new CarTrafficController();
    controller.onEnqueued(enqueuedEvent(1, "North", 1));
    controller.syncSnapshot(
      buildSnapshot({ direction: "North", laneIndex: 1, queue: [carSnapshot(1)] }),
    );

    expect(controller.trackedCarIds()).toContain(1);
  });

  it("plays a car through queue -> crossing -> exit and then removes it", () => {
    const controller = new CarTrafficController();
    controller.onEnqueued(enqueuedEvent(1, "North", 1));
    controller.syncSnapshot(
      buildSnapshot({ direction: "North", laneIndex: 1, queue: [carSnapshot(1)] }),
    );
    expect(controller.trackedCarIds()).toContain(1);

    controller.onCrossing(crossingEvent(1, "North", 1));
    controller.syncSnapshot(
      buildSnapshot({ direction: "North", laneIndex: 1, crossings: [carSnapshot(1, 1_000)] }),
    );
    expect(controller.trackedCarIds()).toContain(1);

    controller.syncSnapshot(buildSnapshot());
    expect(controller.trackedCarIds()).toContain(1);

    controller.tick(CAR_EXITING_MS + 100, buildSnapshot());
    expect(controller.trackedCarIds()).not.toContain(1);
    expect(controller.container.children).toHaveLength(0);
  });
});
