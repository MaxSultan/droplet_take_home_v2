import type { DirectionType } from "@traffic/shared";
import { TURN_OUTGOING } from "@traffic/shared";
import {
  CANVAS_SIZE,
  CAR_EXIT_MARGIN,
  LEFT_TURN_APPROACH_DEPTH,
  LEFT_TURN_CORNER_PULL,
  LEFT_TURN_CROSS_BLEND,
  LEFT_TURN_LANE_ALIGN,
  RIGHT_TURN_ARC,
  TURN_MERGE_OFFSET,
} from "../constants.js";
import {
  INTERSECTION_END,
  INTERSECTION_START,
  incomingLaneCenter,
  outgoingTurnLaneCenterForApproach,
  stopLineCoord,
} from "../lanes/lane-layout.js";

export type PathPoint = { x: number; y: number };

export type CubicBezier = {
  p0: PathPoint;
  p1: PathPoint;
  p2: PathPoint;
  p3: PathPoint;
};

function lerp(start: number, end: number, amount: number): number {
  return start + (end - start) * amount;
}

function offScreenOnOutgoingRoad(outgoing: DirectionType, laneCenter: number): PathPoint {
  switch (outgoing) {
    case "North":
      return { x: laneCenter, y: 0 - CAR_EXIT_MARGIN };
    case "South":
      return { x: laneCenter, y: CANVAS_SIZE + CAR_EXIT_MARGIN };
    case "East":
      return { x: CANVAS_SIZE + CAR_EXIT_MARGIN, y: laneCenter };
    case "West":
      return { x: 0 - CAR_EXIT_MARGIN, y: laneCenter };
  }
}

function outgoingLaneEntryPoint(outgoing: DirectionType, laneCenter: number): PathPoint {
  switch (outgoing) {
    case "North":
      return { x: laneCenter, y: INTERSECTION_START };
    case "South":
      return { x: laneCenter, y: INTERSECTION_END };
    case "East":
      return { x: INTERSECTION_END, y: laneCenter };
    case "West":
      return { x: INTERSECTION_START, y: laneCenter };
  }
}

function mergePointOnOutgoingRoad(outgoing: DirectionType, laneCenter: number): PathPoint {
  switch (outgoing) {
    case "North":
      return { x: laneCenter, y: INTERSECTION_START - TURN_MERGE_OFFSET };
    case "South":
      return { x: laneCenter, y: INTERSECTION_END + TURN_MERGE_OFFSET };
    case "East":
      return { x: INTERSECTION_END + TURN_MERGE_OFFSET, y: laneCenter };
    case "West":
      return { x: INTERSECTION_START - TURN_MERGE_OFFSET, y: laneCenter };
  }
}

function cubicPoint(curve: CubicBezier, curveProgress: number): PathPoint {
  const inverseProgress = 1 - curveProgress;
  const curveProgressSquared = curveProgress * curveProgress;
  const inverseProgressSquared = inverseProgress * inverseProgress;
  const inverseProgressCubed = inverseProgressSquared * inverseProgress;
  const curveProgressCubed = curveProgressSquared * curveProgress;

  return {
    x:
      inverseProgressCubed * curve.p0.x +
      3 * inverseProgressSquared * curveProgress * curve.p1.x +
      3 * inverseProgress * curveProgressSquared * curve.p2.x +
      curveProgressCubed * curve.p3.x,
    y:
      inverseProgressCubed * curve.p0.y +
      3 * inverseProgressSquared * curveProgress * curve.p1.y +
      3 * inverseProgress * curveProgressSquared * curve.p2.y +
      curveProgressCubed * curve.p3.y,
  };
}

function cubicTangent(curve: CubicBezier, curveProgress: number): PathPoint {
  const inverseProgress = 1 - curveProgress;
  return {
    x:
      3 * inverseProgress * inverseProgress * (curve.p1.x - curve.p0.x) +
      6 * inverseProgress * curveProgress * (curve.p2.x - curve.p1.x) +
      3 * curveProgress * curveProgress * (curve.p3.x - curve.p2.x),
    y:
      3 * inverseProgress * inverseProgress * (curve.p1.y - curve.p0.y) +
      6 * inverseProgress * curveProgress * (curve.p2.y - curve.p1.y) +
      3 * curveProgress * curveProgress * (curve.p3.y - curve.p2.y),
  };
}

export function sampleTurnCurve(curve: CubicBezier, curveProgress: number): PathPoint {
  return cubicPoint(curve, Math.max(0, Math.min(1, curveProgress)));
}

export function sampleTurnTangent(curve: CubicBezier, curveProgress: number): PathPoint {
  return cubicTangent(curve, Math.max(0, Math.min(1, curveProgress)));
}

export function turnOutgoingDirection(
  direction: DirectionType,
  laneType: "left" | "right",
): DirectionType {
  return TURN_OUTGOING[direction][laneType];
}

function startPoint(direction: DirectionType, incoming: number, stop: number): PathPoint {
  if (direction === "North" || direction === "South") {
    return { x: incoming, y: stop };
  }
  return { x: stop, y: incoming };
}

function approachTravelVector(direction: DirectionType): PathPoint {
  switch (direction) {
    case "North":
      return { x: 0, y: 1 };
    case "South":
      return { x: 0, y: -1 };
    case "East":
      return { x: -1, y: 0 };
    case "West":
      return { x: 1, y: 0 };
  }
}

function outgoingTravelVector(outgoing: DirectionType): PathPoint {
  switch (outgoing) {
    case "North":
      return { x: 0, y: -1 };
    case "South":
      return { x: 0, y: 1 };
    case "East":
      return { x: 1, y: 0 };
    case "West":
      return { x: -1, y: 0 };
  }
}

function leftTurnControlPoints(
  approach: DirectionType,
  incoming: number,
  entry: PathPoint,
  outgoing: DirectionType,
  p0: PathPoint,
): { p1: PathPoint; p2: PathPoint } {
  const approachDir = approachTravelVector(approach);
  const outgoingDir = outgoingTravelVector(outgoing);

  const p1 = {
    x: p0.x + approachDir.x * LEFT_TURN_APPROACH_DEPTH,
    y: p0.y + approachDir.y * LEFT_TURN_APPROACH_DEPTH,
  };

  let p2x = entry.x - outgoingDir.x * LEFT_TURN_CORNER_PULL;
  let p2y = entry.y - outgoingDir.y * LEFT_TURN_CORNER_PULL;

  if (approach === "North" || approach === "South") {
    p2x = lerp(incoming, p2x, LEFT_TURN_CROSS_BLEND);
    p2y += outgoingDir.x > 0 ? LEFT_TURN_LANE_ALIGN : -LEFT_TURN_LANE_ALIGN;
  } else {
    p2x = lerp(entry.x, p2x, LEFT_TURN_CROSS_BLEND);
    p2y = lerp(incoming, p2y, LEFT_TURN_CROSS_BLEND);
    p2x += outgoingDir.y > 0 ? LEFT_TURN_LANE_ALIGN : -LEFT_TURN_LANE_ALIGN;
  }

  return { p1, p2: { x: p2x, y: p2y } };
}

function rightTurnControlPoints(
  approach: DirectionType,
  p0: PathPoint,
  merge: PathPoint,
): { p1: PathPoint; p2: PathPoint } {
  const corner =
    approach === "North" || approach === "South"
      ? { x: p0.x, y: merge.y }
      : { x: merge.x, y: p0.y };

  return {
    p1: { x: lerp(p0.x, corner.x, RIGHT_TURN_ARC), y: lerp(p0.y, corner.y, RIGHT_TURN_ARC) },
    p2: { x: lerp(merge.x, corner.x, RIGHT_TURN_ARC), y: lerp(merge.y, corner.y, RIGHT_TURN_ARC) },
  };
}

export function turnMergePoint(direction: DirectionType, laneType: "left" | "right"): PathPoint {
  const outgoing = turnOutgoingDirection(direction, laneType);
  const lane = outgoingTurnLaneCenterForApproach(direction, laneType);
  return mergePointOnOutgoingRoad(outgoing, lane);
}

export function turnEntryPoint(direction: DirectionType, laneType: "left" | "right"): PathPoint {
  const outgoing = turnOutgoingDirection(direction, laneType);
  const lane = outgoingTurnLaneCenterForApproach(direction, laneType);
  return outgoingLaneEntryPoint(outgoing, lane);
}

export function turnOffScreenPoint(
  direction: DirectionType,
  laneType: "left" | "right",
): PathPoint {
  const outgoing = turnOutgoingDirection(direction, laneType);
  const lane = outgoingTurnLaneCenterForApproach(direction, laneType);
  return offScreenOnOutgoingRoad(outgoing, lane);
}

export function turnCurve(
  direction: DirectionType,
  laneIndex: number,
  laneType: "left" | "right",
): CubicBezier {
  const incoming = incomingLaneCenter(direction, laneIndex);
  const outgoing = turnOutgoingDirection(direction, laneType);
  const stop = stopLineCoord(direction);
  const outboundLane = outgoingTurnLaneCenterForApproach(direction, laneType);
  const p0 = startPoint(direction, incoming, stop);
  const entry = outgoingLaneEntryPoint(outgoing, outboundLane);
  const merge = mergePointOnOutgoingRoad(outgoing, outboundLane);
  const controls =
    laneType === "left"
      ? leftTurnControlPoints(direction, incoming, entry, outgoing, p0)
      : rightTurnControlPoints(direction, p0, merge);

  return { p0, p1: controls.p1, p2: controls.p2, p3: merge };
}
