import type { DirectionType, LaneType } from "./types.js";

export const LANE_TYPE_SEQUENCE: readonly [LaneType, LaneType, LaneType, LaneType] = [
  "left",
  "straight",
  "straight",
  "right",
];

export type TurnLaneType = "left" | "right";

export const TURN_OUTGOING: Record<DirectionType, Record<TurnLaneType, DirectionType>> = {
  North: { left: "East", right: "West" },
  South: { left: "West", right: "East" },
  East: { left: "South", right: "North" },
  West: { left: "North", right: "South" },
};
