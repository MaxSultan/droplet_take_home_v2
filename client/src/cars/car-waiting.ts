import type { ApproachSnapshot, LaneSnapshot } from "@traffic/shared";
import { canStartCrossing, leadCarHasClearedFollowGap } from "@traffic/shared";
import type { LaneType } from "@traffic/shared";

function laneLightPermits(laneType: LaneType, approach: ApproachSnapshot): boolean {
  return canStartCrossing(laneType, {
    main: approach.mainLight,
    left: approach.leftTurnLight,
  });
}

/**
 * A head-of-line car shows the "waiting" treatment only when its light permits
 * crossing but the car ahead of it in the intersection has not yet advanced far
 * enough to leave a following gap.
 */
export function isHeadCarFollowBlocked(approach: ApproachSnapshot, lane: LaneSnapshot): boolean {
  const head = lane.queue[0];
  if (head === undefined) {
    return false;
  }

  if (!laneLightPermits(lane.type, approach)) {
    return false;
  }

  const lead = lane.crossings[lane.crossings.length - 1];
  if (lead === undefined) {
    return false;
  }

  return !leadCarHasClearedFollowGap(lead);
}
