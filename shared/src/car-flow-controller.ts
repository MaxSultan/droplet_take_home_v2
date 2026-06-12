import type { Intersection } from "./intersection.js";
import { canFitAnotherCar } from "./lane-capacity.js";
import { canStartCrossing } from "./lane-permission.js";
import type { Lane } from "./lane.js";
import type { CarCrossingEvent } from "./socket-events.js";
import type { ApproachLights, DirectionType } from "./types.js";

export class CarFlowController {
  tick(deltaMs: number, intersection: Intersection, phaseRemainingMs: number): CarCrossingEvent[] {
    const events: CarCrossingEvent[] = [];

    for (const approach of intersection.approaches) {
      const lights: ApproachLights = {
        main: approach.mainLight.state,
        left: approach.leftTurnLight.state,
      };

      for (let laneIndex = 0; laneIndex < approach.lanes.length; laneIndex++) {
        const lane = approach.lanes[laneIndex];
        if (!lane) {
          continue;
        }

        events.push(
          ...this.tickLane(approach.direction, laneIndex, lane, lights, deltaMs, phaseRemainingMs),
        );
      }
    }

    return events;
  }

  private tickLane(
    direction: DirectionType,
    laneIndex: number,
    lane: Lane,
    lights: ApproachLights,
    deltaMs: number,
    phaseRemainingMs: number,
  ): CarCrossingEvent[] {
    const events: CarCrossingEvent[] = [];

    for (let index = lane.crossings.length - 1; index >= 0; index--) {
      const car = lane.crossings[index];
      if (car === undefined) {
        continue;
      }

      car.crossingElapsedMs += deltaMs;
      if (car.isCrossingComplete()) {
        lane.crossings.splice(index, 1);
      }
    }

    while (lane.queue.length > 0) {
      const next = lane.queue[0];
      if (next === undefined) {
        return events;
      }

      if (!canStartCrossing(lane.type, lights)) {
        return events;
      }

      if (phaseRemainingMs < next.clearanceMs) {
        return events;
      }

      if (!canFitAnotherCar(lane.crossings, next)) {
        return events;
      }

      lane.queue.shift();
      next.crossingElapsedMs += deltaMs;
      lane.crossings.push(next);
      events.push({
        carId: next.id,
        direction,
        laneIndex,
        laneType: lane.type,
        length: next.length,
        crossingMs: next.crossingMs,
      });
    }

    return events;
  }
}
