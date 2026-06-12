import type { ApproachSnapshot, LaneSnapshot } from "@traffic/shared";
import { canFitAnotherCarLength, canStartCrossing } from "@traffic/shared";
import type { LaneType } from "@traffic/shared";

export type WaitReason = "capacity" | "light" | "not-front" | null;

export function laneLightPermits(laneType: LaneType, approach: ApproachSnapshot): boolean {
  return canStartCrossing(laneType, {
    main: approach.mainLight,
    left: approach.leftTurnLight,
  });
}

export function waitReasonForQueuedCar(
  approach: ApproachSnapshot,
  lane: LaneSnapshot,
  queueIndex: number,
): WaitReason {
  if (queueIndex !== 0) {
    return "not-front";
  }

  if (!laneLightPermits(lane.type, approach)) {
    return "light";
  }

  const next = lane.queue[0];
  if (next === undefined) {
    return null;
  }

  const crossingLengths = lane.crossings.map((car) => car.length);
  if (!canFitAnotherCarLength(crossingLengths, next.length)) {
    return "capacity";
  }

  return null;
}
