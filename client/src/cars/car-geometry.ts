import { CAR_LENGTH_SCALE, LANE_WIDTH } from "../constants.js";

export function displayLength(modelLength: number): number {
  return Math.max(LANE_WIDTH - 2, modelLength * CAR_LENGTH_SCALE);
}
