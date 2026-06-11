import type { ApproachLights, LaneType } from "./types.js";

export function canStartCrossing(laneType: LaneType, approachLights: ApproachLights): boolean {
  const light = laneType === "left" ? approachLights.left : approachLights.main;
  return light === "green" || light === "yellow";
}
