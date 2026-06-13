import { Container } from "pixi.js";
import type {
  CarCrossingEvent,
  CarEnqueuedEvent,
  CarSnapshot,
  DirectionType,
  IntersectionSnapshot,
  LaneType,
} from "@traffic/shared";
import { CAR_ENTERING_MS, CAR_EXITING_MS } from "../constants.js";
import { isHeadCarFollowBlocked } from "./car-waiting.js";
import { crossingPoint, enteringPoint, exitPoint, queuePoint } from "./car-paths.js";
import { CarVisual } from "./car-visual.js";

type PendingCar = { id: number; length: number };

type TrackedCar = {
  id: number;
  direction: DirectionType;
  laneIndex: number;
  laneType: LaneType;
  length: number;
  crossingMs: number;
  visual: CarVisual;
  enteringElapsedMs: number;
  enteringTargetQueueIndex: number;
  exitingElapsedMs: number;
  wasCrossing: boolean;
};

function laneKey(direction: DirectionType, laneIndex: number): string {
  return `${direction}:${laneIndex}`;
}

export class CarTrafficController {
  readonly container = new Container();
  private readonly cars = new Map<number, TrackedCar>();
  private readonly backendCarIds = new Set<number>();
  private readonly pendingByLane = new Map<string, PendingCar[]>();

  /** Ids of every car currently tracked (entering, queued, crossing, or exiting). */
  trackedCarIds(): number[] {
    return [...this.cars.keys()];
  }

  onEnqueued(event: CarEnqueuedEvent): void {
    const key = laneKey(event.direction, event.laneIndex);
    const pending = this.pendingByLane.get(key) ?? [];
    if (!pending.some((car) => car.id === event.carId)) {
      pending.push({ id: event.carId, length: event.length });
      this.pendingByLane.set(key, pending);
    }

    if (this.cars.has(event.carId)) {
      return;
    }

    const visual = new CarVisual();
    this.container.addChild(visual.container);

    this.cars.set(event.carId, {
      id: event.carId,
      direction: event.direction,
      laneIndex: event.laneIndex,
      laneType: event.laneType,
      length: event.length,
      crossingMs: event.crossingMs,
      visual,
      enteringElapsedMs: 0,
      enteringTargetQueueIndex: pending.length - 1,
      exitingElapsedMs: 0,
      wasCrossing: false,
    });
  }

  onCrossing(event: CarCrossingEvent): void {
    const tracked = this.cars.get(event.carId);
    if (!tracked) {
      return;
    }
    tracked.direction = event.direction;
    tracked.laneIndex = event.laneIndex;
    tracked.laneType = event.laneType;
    tracked.length = event.length;
    tracked.crossingMs = event.crossingMs;
    tracked.wasCrossing = true;
    this.removePending(event.direction, event.laneIndex, event.carId);
  }

  syncSnapshot(snapshot: IntersectionSnapshot): void {
    this.backendCarIds.clear();

    for (const approach of snapshot.approaches) {
      for (let laneIndex = 0; laneIndex < approach.lanes.length; laneIndex++) {
        const lane = approach.lanes[laneIndex];
        if (!lane) {
          continue;
        }

        const key = laneKey(approach.direction, laneIndex);
        const queueLengths = lane.queue.map((car) => car.length);

        lane.queue.forEach((car, queueIndex) => {
          this.backendCarIds.add(car.id);
          this.removePending(approach.direction, laneIndex, car.id);
          const backendIds = new Set(lane.queue.map((queued) => queued.id));
          const tracked = this.ensureTrackedCar(
            car,
            approach.direction,
            laneIndex,
            lane.type,
            queueIndex,
            this.effectiveQueueLengths(key, queueLengths, backendIds),
          );
          tracked.enteringTargetQueueIndex = queueIndex;
        });

        for (const car of lane.crossings) {
          this.backendCarIds.add(car.id);
          this.removePending(approach.direction, laneIndex, car.id);
          const tracked = this.ensureTrackedCar(
            car,
            approach.direction,
            laneIndex,
            lane.type,
            lane.queue.length,
            queueLengths,
          );
          tracked.wasCrossing = true;
        }
      }
    }

    for (const [id, tracked] of this.cars.entries()) {
      if (this.backendCarIds.has(id)) {
        continue;
      }

      if (tracked.wasCrossing) {
        if (tracked.exitingElapsedMs === 0) {
          tracked.exitingElapsedMs = 1;
        }
        continue;
      }

      if (tracked.enteringElapsedMs >= CAR_ENTERING_MS) {
        this.removeCar(id);
      }
    }
  }

  tick(deltaMs: number, snapshot: IntersectionSnapshot): void {
    const queueLengthsByLane = new Map<string, number[]>();
    const crossingById = new Map<number, CarSnapshot>();
    const queueIndexById = new Map<number, number>();
    const laneByKey = new Map<
      string,
      {
        approach: (typeof snapshot.approaches)[number];
        lane: (typeof snapshot.approaches)[number]["lanes"][number];
        laneIndex: number;
      }
    >();

    for (const approach of snapshot.approaches) {
      for (let laneIndex = 0; laneIndex < approach.lanes.length; laneIndex++) {
        const lane = approach.lanes[laneIndex];
        if (!lane) {
          continue;
        }

        const key = laneKey(approach.direction, laneIndex);
        const backendLengths = lane.queue.map((car) => car.length);
        const backendIds = new Set(lane.queue.map((car) => car.id));
        queueLengthsByLane.set(key, this.effectiveQueueLengths(key, backendLengths, backendIds));
        laneByKey.set(key, { approach, lane, laneIndex });

        lane.queue.forEach((car, index) => {
          queueIndexById.set(car.id, index);
        });

        for (const car of lane.crossings) {
          crossingById.set(car.id, car);
        }
      }
    }

    for (const tracked of this.cars.values()) {
      const key = laneKey(tracked.direction, tracked.laneIndex);
      const queueLengths = queueLengthsByLane.get(key) ?? [];
      const crossing = crossingById.get(tracked.id);
      const laneContext = laneByKey.get(key);

      if (tracked.exitingElapsedMs > 0) {
        tracked.exitingElapsedMs += deltaMs;
        const progress = Math.min(1, tracked.exitingElapsedMs / CAR_EXITING_MS);
        const laneType = laneContext?.lane.type ?? tracked.laneType;
        const point = exitPoint(tracked.direction, tracked.laneIndex, laneType, progress);
        tracked.visual.setTransform(point.x, point.y, point.rotation, tracked.length, false);
        if (progress >= 1) {
          this.removeCar(tracked.id);
        }
        continue;
      }

      if (crossing) {
        tracked.wasCrossing = true;
        const progress = Math.min(1, crossing.crossingElapsedMs / crossing.crossingMs);
        const laneType = laneContext?.lane.type ?? tracked.laneType;
        const point = crossingPoint(tracked.direction, tracked.laneIndex, laneType, progress);
        tracked.visual.setTransform(point.x, point.y, point.rotation, tracked.length, false);
        continue;
      }

      if (this.backendCarIds.has(tracked.id)) {
        const queueIndex = queueIndexById.get(tracked.id) ?? tracked.enteringTargetQueueIndex;
        tracked.enteringElapsedMs = CAR_ENTERING_MS;
        const point = queuePoint(tracked.direction, tracked.laneIndex, queueIndex, queueLengths);
        const waiting = this.isWaiting(tracked, snapshot, laneContext);
        tracked.visual.setTransform(point.x, point.y, point.rotation, tracked.length, waiting);
        continue;
      }

      if (tracked.enteringElapsedMs < CAR_ENTERING_MS) {
        tracked.enteringElapsedMs += deltaMs;
        const queueIndex = queueIndexById.get(tracked.id) ?? tracked.enteringTargetQueueIndex;
        const lengths = queueLengths.length > 0 ? queueLengths : [tracked.length];
        const progress = Math.min(1, tracked.enteringElapsedMs / CAR_ENTERING_MS);
        const point = enteringPoint(
          tracked.direction,
          tracked.laneIndex,
          queueIndex,
          lengths,
          progress,
        );
        tracked.visual.setTransform(point.x, point.y, point.rotation, tracked.length, false);
      }
    }
  }

  private effectiveQueueLengths(
    key: string,
    backendLengths: number[],
    backendIds: Set<number>,
  ): number[] {
    const pending = this.pendingByLane.get(key) ?? [];
    const extra = pending.filter((car) => !backendIds.has(car.id)).map((car) => car.length);
    return [...backendLengths, ...extra];
  }

  private isWaiting(
    tracked: TrackedCar,
    snapshot: IntersectionSnapshot,
    laneContext:
      | {
          approach: (typeof snapshot.approaches)[number];
          lane: (typeof snapshot.approaches)[number]["lanes"][number];
        }
      | undefined,
  ): boolean {
    if (!laneContext) {
      return false;
    }

    return (
      tracked.id === laneContext.lane.queue[0]?.id &&
      isHeadCarFollowBlocked(laneContext.approach, laneContext.lane)
    );
  }

  private removePending(direction: DirectionType, laneIndex: number, carId: number): void {
    const key = laneKey(direction, laneIndex);
    const pending = this.pendingByLane.get(key);
    if (!pending) {
      return;
    }
    const next = pending.filter((car) => car.id !== carId);
    if (next.length === 0) {
      this.pendingByLane.delete(key);
    } else {
      this.pendingByLane.set(key, next);
    }
  }

  private ensureTrackedCar(
    car: CarSnapshot,
    direction: DirectionType,
    laneIndex: number,
    laneType: LaneType,
    queueIndex: number,
    queueLengths: readonly number[],
  ): TrackedCar {
    const existing = this.cars.get(car.id);
    if (existing) {
      existing.direction = direction;
      existing.laneIndex = laneIndex;
      existing.laneType = laneType;
      existing.length = car.length;
      existing.crossingMs = car.crossingMs;
      existing.enteringTargetQueueIndex = queueIndex;
      return existing;
    }

    const visual = new CarVisual();
    this.container.addChild(visual.container);
    const tracked: TrackedCar = {
      id: car.id,
      direction,
      laneIndex,
      laneType,
      length: car.length,
      crossingMs: car.crossingMs,
      visual,
      enteringElapsedMs: CAR_ENTERING_MS,
      enteringTargetQueueIndex: queueIndex,
      exitingElapsedMs: 0,
      wasCrossing: false,
    };
    this.cars.set(car.id, tracked);

    const point = queuePoint(direction, laneIndex, queueIndex, queueLengths);
    tracked.visual.setTransform(point.x, point.y, point.rotation, car.length, false);
    return tracked;
  }

  private removeCar(id: number): void {
    const tracked = this.cars.get(id);
    if (!tracked) {
      return;
    }
    this.removePending(tracked.direction, tracked.laneIndex, id);
    this.container.removeChild(tracked.visual.container);
    tracked.visual.container.destroy({ children: true });
    this.cars.delete(id);
  }
}
