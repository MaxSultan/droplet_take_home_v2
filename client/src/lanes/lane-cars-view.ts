import { Graphics } from "pixi.js";
import type { CarSnapshot, DirectionType, LaneSnapshot } from "@traffic/shared";
import { LANE_WIDTH, STOP_LINE_OFFSET } from "../constants.js";
import type { LanePlacement } from "./lane-layout.js";
import { INTERSECTION_END, INTERSECTION_START } from "./lane-layout.js";

const CAR_LENGTH_SCALE = 8;
const CAR_GAP = 2;
const QUEUE_COLOR = 0x3498db;
const CROSSING_COLOR = 0xe67e22;

function displayLength(length: number): number {
  return Math.max(LANE_WIDTH - 2, length * CAR_LENGTH_SCALE);
}

type Axis = "x" | "y";

function approachAxis(direction: DirectionType): Axis {
  return direction === "East" || direction === "West" ? "y" : "x";
}

function stopLineCoord(direction: DirectionType): number {
  switch (direction) {
    case "North":
      return INTERSECTION_START - STOP_LINE_OFFSET;
    case "South":
      return INTERSECTION_END + STOP_LINE_OFFSET;
    case "East":
      return INTERSECTION_END + STOP_LINE_OFFSET;
    case "West":
      return INTERSECTION_START - STOP_LINE_OFFSET;
  }
}

function upstreamSign(direction: DirectionType): number {
  switch (direction) {
    case "North":
    case "West":
      return -1;
    case "South":
    case "East":
      return 1;
  }
}

function crossingSpan(direction: DirectionType): number {
  const stopLine = stopLineCoord(direction);
  const exit =
    direction === "North" || direction === "West" ? INTERSECTION_END : INTERSECTION_START;
  return Math.abs(exit - stopLine);
}

function drawCarRect(
  graphics: Graphics,
  centerX: number,
  centerY: number,
  width: number,
  height: number,
  color: number,
): void {
  graphics.rect(centerX - width / 2, centerY - height / 2, width, height).fill(color);
}

function drawQueueCar(
  graphics: Graphics,
  direction: DirectionType,
  placement: LanePlacement,
  car: CarSnapshot,
  upstreamOffset: number,
): void {
  const axis = approachAxis(direction);
  const length = displayLength(car.length);
  const laneCenter = axis === "x" ? placement.x : placement.y;
  const stopLine = stopLineCoord(direction);
  const sign = upstreamSign(direction);
  const along = stopLine + sign * (upstreamOffset + length / 2);

  const centerX = axis === "x" ? laneCenter : along;
  const centerY = axis === "y" ? laneCenter : along;
  const width = axis === "x" ? LANE_WIDTH - 2 : length;
  const height = axis === "y" ? LANE_WIDTH - 2 : length;

  drawCarRect(graphics, centerX, centerY, width, height, QUEUE_COLOR);
}

function drawCrossingCar(
  graphics: Graphics,
  direction: DirectionType,
  placement: LanePlacement,
  car: CarSnapshot,
): void {
  const axis = approachAxis(direction);
  const length = displayLength(car.length);
  const laneCenter = axis === "x" ? placement.x : placement.y;
  const stopLine = stopLineCoord(direction);
  const intoSign = -upstreamSign(direction);
  const progress = Math.min(1, car.crossingElapsedMs / car.crossingMs);
  const along = stopLine + intoSign * (crossingSpan(direction) * progress + length / 2);

  const centerX = axis === "x" ? laneCenter : along;
  const centerY = axis === "y" ? laneCenter : along;
  const width = axis === "x" ? LANE_WIDTH - 2 : length;
  const height = axis === "y" ? LANE_WIDTH - 2 : length;

  drawCarRect(graphics, centerX, centerY, width, height, CROSSING_COLOR);
}

export class LaneCarsView {
  readonly graphics = new Graphics();

  render(
    direction: DirectionType,
    lanes: readonly LaneSnapshot[],
    placements: readonly LanePlacement[],
  ): void {
    this.graphics.clear();

    for (let index = 0; index < lanes.length; index++) {
      const lane = lanes[index];
      const placement = placements[index];
      if (!lane || !placement) {
        continue;
      }

      let upstreamOffset = CAR_GAP;
      for (const car of lane.queue) {
        drawQueueCar(this.graphics, direction, placement, car, upstreamOffset);
        upstreamOffset += displayLength(car.length) + CAR_GAP;
      }

      for (const car of lane.crossings) {
        drawCrossingCar(this.graphics, direction, placement, car);
      }
    }
  }
}
