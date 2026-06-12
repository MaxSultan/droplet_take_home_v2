import type { DirectionType, LaneType } from "@traffic/shared";
import {
  CANVAS_SIZE,
  LANE_WIDTH,
  MEDIAN_WIDTH,
  ROAD_CENTER,
  ROAD_HALF_WIDTH,
  SIGNAL_LINE_OFFSET,
  STOP_LINE_OFFSET,
} from "../constants.js";

export type LanePlacement = {
  x: number;
  y: number;
  rotation: number;
};

const LANE_OFFSETS_DRIVER_LEFT_TO_RIGHT = [
  LANE_WIDTH * 1.5,
  LANE_WIDTH * 0.5,
  -LANE_WIDTH * 0.5,
  -LANE_WIDTH * 1.5,
] as const;

const LANE_OFFSETS_DRIVER_RIGHT_TO_LEFT = [
  -LANE_WIDTH * 1.5,
  -LANE_WIDTH * 0.5,
  LANE_WIDTH * 0.5,
  LANE_WIDTH * 1.5,
] as const;

export const INTERSECTION_START = ROAD_CENTER - ROAD_HALF_WIDTH;
export const INTERSECTION_END = ROAD_CENTER + ROAD_HALF_WIDTH;
const HALF_CENTER_OFFSET = ROAD_HALF_WIDTH / 2;

function westHalfCenterX(): number {
  return ROAD_CENTER - HALF_CENTER_OFFSET;
}

function eastHalfCenterX(): number {
  return ROAD_CENTER + HALF_CENTER_OFFSET;
}

function northHalfCenterY(): number {
  return ROAD_CENTER - HALF_CENTER_OFFSET;
}

function southHalfCenterY(): number {
  return ROAD_CENTER + HALF_CENTER_OFFSET;
}

function laneCenters(halfCenter: number, offsets: readonly number[]): readonly number[] {
  return offsets.map((offset) => halfCenter + offset);
}

const LANE_TYPES: readonly LaneType[] = ["left", "straight", "straight", "right"];

function incomingLaneCenters(direction: DirectionType): readonly number[] {
  switch (direction) {
    case "North":
      return [...laneCenters(westHalfCenterX(), LANE_OFFSETS_DRIVER_RIGHT_TO_LEFT)].reverse();
    case "South":
      return [...laneCenters(eastHalfCenterX(), LANE_OFFSETS_DRIVER_LEFT_TO_RIGHT)].reverse();
    case "East":
      return laneCenters(northHalfCenterY(), LANE_OFFSETS_DRIVER_LEFT_TO_RIGHT);
    case "West":
      return [...laneCenters(southHalfCenterY(), LANE_OFFSETS_DRIVER_LEFT_TO_RIGHT)].reverse();
  }
}

function worldAngleForLane(direction: DirectionType, laneType: LaneType): number {
  const leftTurnScreenAngle: Record<DirectionType, number> = {
    North: Math.PI,
    South: 0,
    East: Math.PI / 2,
    West: -Math.PI / 2,
  };

  if (laneType === "left") {
    return leftTurnScreenAngle[direction];
  }

  const travelAngles: Record<DirectionType, Record<"straight" | "right", number>> = {
    North: { straight: Math.PI / 2, right: Math.PI },
    South: { straight: -Math.PI / 2, right: 0 },
    East: { straight: Math.PI, right: -Math.PI / 2 },
    West: { straight: 0, right: Math.PI / 2 },
  };
  return travelAngles[direction][laneType];
}

function pixiRotationForLane(direction: DirectionType, laneType: LaneType): number {
  return worldAngleForLane(direction, laneType) - Math.PI / 2;
}

export function approachHeading(direction: DirectionType): number {
  switch (direction) {
    case "North":
      return 0;
    case "South":
      return Math.PI;
    case "East":
      return -Math.PI / 2;
    case "West":
      return Math.PI / 2;
  }
}

export type SignalPlacements = {
  leftTurn: { x: number; y: number };
  main: { x: number; y: number };
  heading: number;
};

export function signalPlacementsForDirection(direction: DirectionType): SignalPlacements {
  const lanes = incomingLaneCenters(direction);
  const leftLane = lanes[0];
  const straightLane1 = lanes[1];
  const straightLane2 = lanes[2];
  if (leftLane === undefined || straightLane1 === undefined || straightLane2 === undefined) {
    throw new Error(`Missing lane centers for ${direction}`);
  }
  const straightMid = (straightLane1 + straightLane2) / 2;
  const heading = approachHeading(direction);

  switch (direction) {
    case "North":
      return {
        leftTurn: { x: leftLane, y: INTERSECTION_START - STOP_LINE_OFFSET - SIGNAL_LINE_OFFSET },
        main: { x: straightMid, y: INTERSECTION_START - STOP_LINE_OFFSET - SIGNAL_LINE_OFFSET },
        heading,
      };
    case "South":
      return {
        leftTurn: { x: leftLane, y: INTERSECTION_END + STOP_LINE_OFFSET + SIGNAL_LINE_OFFSET },
        main: { x: straightMid, y: INTERSECTION_END + STOP_LINE_OFFSET + SIGNAL_LINE_OFFSET },
        heading,
      };
    case "East":
      return {
        leftTurn: { x: INTERSECTION_END + STOP_LINE_OFFSET + SIGNAL_LINE_OFFSET, y: leftLane },
        main: { x: INTERSECTION_END + STOP_LINE_OFFSET + SIGNAL_LINE_OFFSET, y: straightMid },
        heading,
      };
    case "West":
      return {
        leftTurn: { x: INTERSECTION_START - STOP_LINE_OFFSET - SIGNAL_LINE_OFFSET, y: leftLane },
        main: { x: INTERSECTION_START - STOP_LINE_OFFSET - SIGNAL_LINE_OFFSET, y: straightMid },
        heading,
      };
  }
}

function buildLanePlacements(
  direction: DirectionType,
  axis: "x" | "y",
  approachCoord: number,
): readonly LanePlacement[] {
  const centers = incomingLaneCenters(direction);
  return LANE_TYPES.map((laneType, index) => {
    const center = centers[index];
    if (center === undefined) {
      throw new Error(`Missing lane center for ${direction} index ${index}`);
    }
    const rotation = pixiRotationForLane(direction, laneType);
    if (axis === "x") {
      return { x: center, y: approachCoord, rotation };
    }
    return { x: approachCoord, y: center, rotation };
  });
}

export function incomingLaneCenter(direction: DirectionType, laneIndex: number): number {
  const center = incomingLaneCenters(direction)[laneIndex];
  if (center === undefined) {
    throw new Error(`Missing lane center for ${direction} index ${laneIndex}`);
  }
  return center;
}

export function outgoingTurnLaneIndex(outgoing: DirectionType, laneType: "left" | "right"): number {
  switch (outgoing) {
    case "North":
    case "South":
      return laneType === "left" ? 2 : 0;
    case "West":
      return laneType === "left" ? 0 : 2;
    case "East":
      return laneType === "left" ? 2 : 0;
  }
}

export function outgoingTurnLaneCenter(
  outgoing: DirectionType,
  laneType: "left" | "right",
): number {
  const index = outgoingTurnLaneIndex(outgoing, laneType);
  const center = outgoingLaneCenters(outgoing)[index];
  if (center === undefined) {
    throw new Error(`Missing outgoing turn lane for ${outgoing} ${laneType}`);
  }
  return center;
}

/** Inner southbound departure lane on the west half (x≈276), clear of south approach traffic. */
export function westHalfSouthboundTurnLaneCenter(): number {
  const center = laneCenters(westHalfCenterX(), [LANE_WIDTH * 1, 0, -LANE_WIDTH * 1] as const)[0];
  if (center === undefined) {
    throw new Error("Missing west-half southbound turn lane");
  }
  return center;
}

/** @deprecated Use outgoingTurnLaneIndex(outgoing, laneType) */
export function outgoingLaneIndex(laneType: "left" | "right"): number {
  return laneType === "left" ? 0 : 2;
}

export function outgoingLaneCenters(outgoingTravel: DirectionType): readonly number[] {
  const outgoingOffsets = [LANE_WIDTH * 1, 0, -LANE_WIDTH * 1] as const;
  switch (outgoingTravel) {
    case "South":
      return laneCenters(eastHalfCenterX(), outgoingOffsets);
    case "North":
      return laneCenters(eastHalfCenterX(), outgoingOffsets);
    case "West":
      return laneCenters(northHalfCenterY(), outgoingOffsets);
    case "East":
      return laneCenters(southHalfCenterY(), outgoingOffsets);
  }
}

export function stopLineCoord(direction: DirectionType): number {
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

export function upstreamSign(direction: DirectionType): number {
  switch (direction) {
    case "North":
    case "West":
      return -1;
    case "South":
    case "East":
      return 1;
  }
}

export function travelAngle(direction: DirectionType): number {
  switch (direction) {
    case "North":
      return Math.PI / 2;
    case "South":
      return -Math.PI / 2;
    case "East":
      return Math.PI;
    case "West":
      return 0;
  }
}

export function outgoingTravelAngle(outgoing: DirectionType): number {
  switch (outgoing) {
    case "North":
      return -Math.PI / 2;
    case "South":
      return Math.PI / 2;
    case "East":
      return 0;
    case "West":
      return Math.PI;
  }
}

export const TURN_OUTGOING: Record<DirectionType, { left: DirectionType; right: DirectionType }> = {
  North: { left: "East", right: "West" },
  South: { left: "West", right: "East" },
  East: { left: "South", right: "North" },
  West: { left: "North", right: "South" },
};

export function outgoingTurnLaneCenterForApproach(
  approach: DirectionType,
  laneType: "left" | "right",
): number {
  const outgoing = TURN_OUTGOING[approach][laneType];
  if (outgoing === "South" && (approach === "East" || approach === "West")) {
    return westHalfSouthboundTurnLaneCenter();
  }
  return outgoingTurnLaneCenter(outgoing, laneType);
}

export function lanePlacementsForDirection(direction: DirectionType): readonly LanePlacement[] {
  const stopCoord = stopLineCoord(direction);
  switch (direction) {
    case "North":
    case "South":
      return buildLanePlacements(direction, "x", stopCoord + upstreamSign(direction) * 20);
    case "East":
    case "West":
      return buildLanePlacements(direction, "y", stopCoord + upstreamSign(direction) * 20);
  }
}

export type LaneStripeAxis = "x" | "y";

export type LaneStripe = {
  axis: LaneStripeAxis;
  position: number;
  start: number;
  end: number;
  dashed: boolean;
};

function dashedApproachSegments(axis: LaneStripeAxis, position: number): LaneStripe[] {
  if (axis === "y") {
    return [
      { axis, position, start: 0, end: INTERSECTION_START, dashed: true },
      { axis, position, start: INTERSECTION_END, end: CANVAS_SIZE, dashed: true },
    ];
  }
  return [
    { axis, position, start: 0, end: INTERSECTION_START, dashed: true },
    { axis, position, start: INTERSECTION_END, end: CANVAS_SIZE, dashed: true },
  ];
}

function solidIntersectionSegment(axis: LaneStripeAxis, position: number): LaneStripe {
  return { axis, position, start: INTERSECTION_START, end: INTERSECTION_END, dashed: false };
}

function internalDividerPositions(centers: readonly number[]): number[] {
  const dividers: number[] = [];
  for (let index = 0; index < centers.length - 1; index++) {
    const current = centers[index];
    const next = centers[index + 1];
    if (current !== undefined && next !== undefined) {
      dividers.push((current + next) / 2);
    }
  }
  return dividers;
}

function addLaneGroupStripes(
  stripes: LaneStripe[],
  axis: LaneStripeAxis,
  centers: readonly number[],
): void {
  for (const position of internalDividerPositions(centers)) {
    stripes.push(
      ...dashedApproachSegments(axis, position),
      solidIntersectionSegment(axis, position),
    );
  }
}

export function laneStripes(): readonly LaneStripe[] {
  const stripes: LaneStripe[] = [];

  addLaneGroupStripes(
    stripes,
    "y",
    laneCenters(westHalfCenterX(), LANE_OFFSETS_DRIVER_RIGHT_TO_LEFT),
  );
  addLaneGroupStripes(
    stripes,
    "y",
    laneCenters(eastHalfCenterX(), LANE_OFFSETS_DRIVER_LEFT_TO_RIGHT),
  );
  addLaneGroupStripes(
    stripes,
    "x",
    laneCenters(northHalfCenterY(), LANE_OFFSETS_DRIVER_RIGHT_TO_LEFT),
  );
  addLaneGroupStripes(
    stripes,
    "x",
    laneCenters(southHalfCenterY(), LANE_OFFSETS_DRIVER_LEFT_TO_RIGHT),
  );

  return stripes;
}

export function roadEdgeStripes(): readonly LaneStripe[] {
  return [
    { axis: "y", position: INTERSECTION_START, start: 0, end: CANVAS_SIZE, dashed: false },
    { axis: "y", position: INTERSECTION_END, start: 0, end: CANVAS_SIZE, dashed: false },
    { axis: "x", position: INTERSECTION_START, start: 0, end: CANVAS_SIZE, dashed: false },
    { axis: "x", position: INTERSECTION_END, start: 0, end: CANVAS_SIZE, dashed: false },
  ];
}

export function stopLines(): readonly LaneStripe[] {
  const northIncoming = laneCenters(westHalfCenterX(), LANE_OFFSETS_DRIVER_RIGHT_TO_LEFT);
  const southIncoming = laneCenters(eastHalfCenterX(), LANE_OFFSETS_DRIVER_LEFT_TO_RIGHT);
  const eastIncoming = laneCenters(northHalfCenterY(), LANE_OFFSETS_DRIVER_RIGHT_TO_LEFT);
  const westIncoming = laneCenters(southHalfCenterY(), LANE_OFFSETS_DRIVER_LEFT_TO_RIGHT);

  const span = (centers: readonly number[]) => {
    const first = centers[0];
    const last = centers[centers.length - 1];
    if (first === undefined || last === undefined) {
      return { start: 0, end: 0 };
    }
    return { start: first - LANE_WIDTH / 2, end: last + LANE_WIDTH / 2 };
  };

  const northSpan = span(northIncoming);
  const southSpan = span(southIncoming);
  const eastSpan = span(eastIncoming);
  const westSpan = span(westIncoming);

  return [
    {
      axis: "x",
      position: INTERSECTION_START - STOP_LINE_OFFSET,
      start: northSpan.start,
      end: northSpan.end,
      dashed: false,
    },
    {
      axis: "x",
      position: INTERSECTION_END + STOP_LINE_OFFSET,
      start: southSpan.start,
      end: southSpan.end,
      dashed: false,
    },
    {
      axis: "y",
      position: INTERSECTION_START - STOP_LINE_OFFSET,
      start: westSpan.start,
      end: westSpan.end,
      dashed: false,
    },
    {
      axis: "y",
      position: INTERSECTION_END + STOP_LINE_OFFSET,
      start: eastSpan.start,
      end: eastSpan.end,
      dashed: false,
    },
  ];
}

export function medianRects(): readonly { x: number; y: number; width: number; height: number }[] {
  const half = MEDIAN_WIDTH / 2;
  return [
    { x: ROAD_CENTER - half, y: 0, width: MEDIAN_WIDTH, height: INTERSECTION_START },
    {
      x: ROAD_CENTER - half,
      y: INTERSECTION_END,
      width: MEDIAN_WIDTH,
      height: CANVAS_SIZE - INTERSECTION_END,
    },
    { x: 0, y: ROAD_CENTER - half, width: INTERSECTION_START, height: MEDIAN_WIDTH },
    {
      x: INTERSECTION_END,
      y: ROAD_CENTER - half,
      width: CANVAS_SIZE - INTERSECTION_END,
      height: MEDIAN_WIDTH,
    },
  ];
}

export function outgoingLaneStripes(): readonly LaneStripe[] {
  const outgoingOffsets = [LANE_WIDTH * 1, 0, -LANE_WIDTH * 1] as const;
  const stripes: LaneStripe[] = [];

  const southboundOutgoing = laneCenters(eastHalfCenterX(), outgoingOffsets);
  for (const x of southboundOutgoing) {
    stripes.push({
      axis: "y",
      position: x,
      start: INTERSECTION_END,
      end: CANVAS_SIZE,
      dashed: true,
    });
  }

  const northboundOutgoing = laneCenters(eastHalfCenterX(), outgoingOffsets);
  for (const x of northboundOutgoing) {
    stripes.push({ axis: "y", position: x, start: 0, end: INTERSECTION_START, dashed: true });
  }

  const westboundOutgoing = laneCenters(northHalfCenterY(), outgoingOffsets);
  for (const y of westboundOutgoing) {
    stripes.push({
      axis: "x",
      position: y,
      start: 0,
      end: INTERSECTION_START,
      dashed: true,
    });
  }

  const eastboundOutgoing = laneCenters(southHalfCenterY(), outgoingOffsets);
  for (const y of eastboundOutgoing) {
    stripes.push({
      axis: "x",
      position: y,
      start: INTERSECTION_END,
      end: CANVAS_SIZE,
      dashed: true,
    });
  }

  return stripes;
}
