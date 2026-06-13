import type { Intersection } from "./intersection.js";
import { leadCarHasClearedFollowGap } from "./lane-capacity.js";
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

    lane.advanceCrossings(deltaMs);

    let next = lane.headOfQueue();
    while (next !== undefined) {
      if (!canStartCrossing(lane.type, lights)) {
        return events;
      }

      if (phaseRemainingMs < next.clearanceMs) {
        return events;
      }

      const lead = lane.crossings[lane.crossings.length - 1];
      if (lead !== undefined && !leadCarHasClearedFollowGap(lead)) {
        return events;
      }

      const crossing = lane.beginCrossing(deltaMs);
      if (crossing === undefined) {
        return events;
      }
      events.push({
        carId: crossing.id,
        direction,
        laneIndex,
        laneType: lane.type,
        length: crossing.length,
        crossingMs: crossing.crossingMs,
      });

      next = lane.headOfQueue();
    }

    return events;
  }
}
