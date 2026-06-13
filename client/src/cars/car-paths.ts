import type { DirectionType, LaneType } from "@traffic/shared";
import {
  CANVAS_SIZE,
  CAR_EXIT_MARGIN,
  STRAIGHT_EXIT_EXTENSION,
  TURN_ROTATION_BLEND_START,
} from "../constants.js";
import { displayLength } from "./car-geometry.js";
import { computeQueueAlongPositions } from "./queue-layout.js";
import {
  sampleTurnCurve,
  sampleTurnTangent,
  turnCurve,
  turnMergePoint,
  turnOffScreenPoint,
  turnOutgoingDirection,
} from "./turn-paths.js";
import {
  INTERSECTION_END,
  INTERSECTION_START,
  incomingLaneCenter,
  stopLineCoord,
  travelAngle,
  outgoingTravelAngle,
  upstreamSign,
} from "../lanes/lane-layout.js";

export { displayLength } from "./car-geometry.js";

export type CarPoint = {
  x: number;
  y: number;
  rotation: number;
};

function pixiRotation(travelRadians: number): number {
  return travelRadians - Math.PI / 2;
}

function lerp(start: number, end: number, amount: number): number {
  return start + (end - start) * amount;
}

function lerpAngle(from: number, to: number, amount: number): number {
  let diff = to - from;
  while (diff > Math.PI) {
    diff -= Math.PI * 2;
  }
  while (diff < -Math.PI) {
    diff += Math.PI * 2;
  }
  return from + diff * amount;
}

function rotationFromDelta(dx: number, dy: number): number {
  if (Math.abs(dx) < 0.001 && Math.abs(dy) < 0.001) {
    return 0;
  }
  return pixiRotation(Math.atan2(dy, dx));
}

function rotationFromPath(
  sample: (progress: number) => { x: number; y: number },
  progress: number,
): number {
  const delta = 0.01;
  const p0 = sample(Math.max(0, progress - delta));
  const p1 = sample(Math.min(1, progress + delta));
  return rotationFromDelta(p1.x - p0.x, p1.y - p0.y);
}

function pointOnAxis(
  direction: DirectionType,
  laneCenter: number,
  along: number,
  rotation: number,
): CarPoint {
  if (direction === "North" || direction === "South") {
    return { x: laneCenter, y: along, rotation: pixiRotation(rotation) };
  }
  return { x: along, y: laneCenter, rotation: pixiRotation(rotation) };
}

function edgeCoord(direction: DirectionType): number {
  switch (direction) {
    case "North":
      return 0;
    case "South":
      return CANVAS_SIZE;
    case "East":
      return CANVAS_SIZE;
    case "West":
      return 0;
  }
}

export function spawnPoint(direction: DirectionType, laneIndex: number, length: number): CarPoint {
  const laneCenter = incomingLaneCenter(direction, laneIndex);
  const travel = travelAngle(direction);
  const sign = upstreamSign(direction);
  const spawnAlong = edgeCoord(direction) + sign * (3 + displayLength(length) / 2);
  return pointOnAxis(direction, laneCenter, spawnAlong, travel);
}

export function queuePoint(
  direction: DirectionType,
  laneIndex: number,
  queueIndex: number,
  queueLengths: readonly number[],
): CarPoint {
  const laneCenter = incomingLaneCenter(direction, laneIndex);
  const travel = travelAngle(direction);
  const alongPositions = computeQueueAlongPositions(direction, queueLengths);
  const along = alongPositions[queueIndex] ?? stopLineCoord(direction);

  return pointOnAxis(direction, laneCenter, along, travel);
}

function straightPosition(
  direction: DirectionType,
  laneIndex: number,
  progress: number,
): { x: number; y: number } {
  const laneCenter = incomingLaneCenter(direction, laneIndex);
  const stopLine = stopLineCoord(direction);
  const into = -upstreamSign(direction);
  const end = direction === "North" || direction === "West" ? INTERSECTION_END : INTERSECTION_START;
  const exit = end + into * CAR_EXIT_MARGIN;
  const along = stopLine + into * Math.abs(exit - stopLine) * progress;

  if (direction === "North" || direction === "South") {
    return { x: laneCenter, y: along };
  }
  return { x: along, y: laneCenter };
}

function turnCrossingPoint(
  direction: DirectionType,
  laneIndex: number,
  laneType: "left" | "right",
  crossingProgress: number,
): CarPoint {
  const outgoing = turnOutgoingDirection(direction, laneType);
  const travel = outgoingTravelAngle(outgoing);
  const progress = Math.min(1, crossingProgress);
  const curve = turnCurve(direction, laneIndex, laneType);
  const position = sampleTurnCurve(curve, progress);
  const tangent = sampleTurnTangent(curve, progress);
  const tangentRotation = rotationFromDelta(tangent.x, tangent.y);
  const travelRotation = pixiRotation(travel);
  const blend =
    progress <= TURN_ROTATION_BLEND_START
      ? 0
      : (progress - TURN_ROTATION_BLEND_START) / (1 - TURN_ROTATION_BLEND_START);

  return {
    x: position.x,
    y: position.y,
    rotation: lerpAngle(tangentRotation, travelRotation, blend),
  };
}

function turnExitPoint(
  direction: DirectionType,
  laneType: "left" | "right",
  exitProgress: number,
): CarPoint {
  const merge = turnMergePoint(direction, laneType);
  const off = turnOffScreenPoint(direction, laneType);
  const progress = Math.min(1, exitProgress);
  const outgoing = turnOutgoingDirection(direction, laneType);
  return {
    x: lerp(merge.x, off.x, progress),
    y: lerp(merge.y, off.y, progress),
    rotation: pixiRotation(outgoingTravelAngle(outgoing)),
  };
}

function straightCrossingPoint(
  direction: DirectionType,
  laneIndex: number,
  progress: number,
): CarPoint {
  const sampleAlongPath = (pathProgress: number) =>
    straightPosition(direction, laneIndex, pathProgress);
  const position = sampleAlongPath(progress);
  return {
    ...position,
    rotation: rotationFromPath(sampleAlongPath, progress),
  };
}

export function crossingPoint(
  direction: DirectionType,
  laneIndex: number,
  laneType: LaneType,
  progress: number,
): CarPoint {
  if (laneType === "straight") {
    return straightCrossingPoint(direction, laneIndex, progress);
  }
  return turnCrossingPoint(direction, laneIndex, laneType, progress);
}

function straightExitPoint(
  direction: DirectionType,
  laneIndex: number,
  progress: number,
): CarPoint {
  const start = straightPosition(direction, laneIndex, 1);
  const beyond = straightPosition(direction, laneIndex, 1 + STRAIGHT_EXIT_EXTENSION);
  return {
    x: lerp(start.x, beyond.x, progress),
    y: lerp(start.y, beyond.y, progress),
    rotation: rotationFromDelta(beyond.x - start.x, beyond.y - start.y),
  };
}

export function exitPoint(
  direction: DirectionType,
  laneIndex: number,
  laneType: LaneType,
  progress: number,
): CarPoint {
  if (laneType === "straight") {
    return straightExitPoint(direction, laneIndex, progress);
  }
  return turnExitPoint(direction, laneType, progress);
}

export function enteringPoint(
  direction: DirectionType,
  laneIndex: number,
  queueIndex: number,
  queueLengths: readonly number[],
  enteringProgress: number,
): CarPoint {
  const target = queuePoint(direction, laneIndex, queueIndex, queueLengths);
  const spawn = spawnPoint(direction, laneIndex, queueLengths[queueIndex] ?? 1);
  const progress = Math.min(1, enteringProgress);
  const sampleAlongPath = (pathProgress: number) => ({
    x: lerp(spawn.x, target.x, pathProgress),
    y: lerp(spawn.y, target.y, pathProgress),
  });
  const position = sampleAlongPath(progress);
  return {
    ...position,
    rotation: rotationFromPath(sampleAlongPath, progress),
  };
}
