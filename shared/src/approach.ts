import { LANE_TYPE_SEQUENCE } from "./lane-config.js";
import { Lane } from "./lane.js";
import { Light } from "./light.js";
import type { DirectionType, LeftTurnLight, MainLight } from "./types.js";

export class Approach {
  readonly lanes: readonly [Lane, Lane, Lane, Lane];
  readonly mainLight: Light<MainLight>;
  readonly leftTurnLight: Light<LeftTurnLight>;

  constructor(readonly direction: DirectionType) {
    this.lanes = [
      new Lane(LANE_TYPE_SEQUENCE[0]),
      new Lane(LANE_TYPE_SEQUENCE[1]),
      new Lane(LANE_TYPE_SEQUENCE[2]),
      new Lane(LANE_TYPE_SEQUENCE[3]),
    ];
    this.mainLight = new Light<MainLight>("red");
    this.leftTurnLight = new Light<LeftTurnLight>("red");
  }
}
