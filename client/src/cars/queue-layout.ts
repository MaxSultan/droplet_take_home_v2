import type { DirectionType } from "@traffic/shared";
import { CANVAS_SIZE, CAR_GAP, MIN_QUEUE_GAP } from "../constants.js";
import { displayLength } from "./car-geometry.js";
import { stopLineCoord, upstreamSign } from "../lanes/lane-layout.js";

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

export function maxQueueUpstream(direction: DirectionType): number {
  const stopLine = stopLineCoord(direction);
  const edge = edgeCoord(direction);
  return Math.abs(stopLine - edge) - CAR_GAP * 2;
}

function computeQueueCenterOffsets(queueLengths: readonly number[]): number[] {
  const centers: number[] = [];
  let upstream = CAR_GAP;

  for (const modelLength of queueLengths) {
    const length = displayLength(modelLength);
    centers.push(upstream + length / 2);
    upstream += length + CAR_GAP;
  }

  return centers;
}

export function computeQueueAlongPositions(
  direction: DirectionType,
  queueLengths: readonly number[],
): number[] {
  if (queueLengths.length === 0) {
    return [];
  }

  const stopLine = stopLineCoord(direction);
  const sign = upstreamSign(direction);
  const maxUpstream = maxQueueUpstream(direction);

  let centers = computeQueueCenterOffsets(queueLengths);
  const lastIndex = centers.length - 1;
  const lastLength = displayLength(queueLengths[lastIndex] ?? 1);
  const totalSpan = (centers[lastIndex] ?? 0) + lastLength / 2;

  if (totalSpan > maxUpstream && totalSpan > 0) {
    const scale = maxUpstream / totalSpan;
    centers = centers.map((center) => center * scale);

    for (let index = 1; index < centers.length; index++) {
      const previousLength = displayLength(queueLengths[index - 1] ?? 1);
      const currentLength = displayLength(queueLengths[index] ?? 1);
      const minimum = (previousLength + currentLength) / 2 + MIN_QUEUE_GAP;
      const previous = centers[index - 1];
      const current = centers[index];
      if (previous !== undefined && current !== undefined && current - previous < minimum) {
        centers[index] = previous + minimum;
      }
    }
  }

  return centers.map((center) => stopLine + sign * center);
}

export function queueCentersDoNotOverlap(queueLengths: readonly number[]): boolean {
  const centers = computeQueueCenterOffsets(queueLengths);
  for (let index = 1; index < centers.length; index++) {
    const previousLength = displayLength(queueLengths[index - 1] ?? 1);
    const currentLength = displayLength(queueLengths[index] ?? 1);
    const minimum = (previousLength + currentLength) / 2 + MIN_QUEUE_GAP;
    const previous = centers[index - 1];
    const current = centers[index];
    if (previous !== undefined && current !== undefined && current - previous < minimum - 0.01) {
      return false;
    }
  }
  return true;
}
