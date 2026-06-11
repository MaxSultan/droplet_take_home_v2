import { Lane } from "./lane.js";
import { Light } from "./light.js";
import type { DirectionType, LeftTurnLight, MainLight } from "./types.js";

export class Approach {
  readonly lanes: readonly [Lane, Lane, Lane, Lane];
  readonly mainLight: Light<MainLight>;
  readonly leftTurnLight: Light<LeftTurnLight>;

  constructor(readonly direction: DirectionType) {
    this.lanes = [new Lane("left"), new Lane("straight"), new Lane("straight"), new Lane("right")];
    this.mainLight = new Light<MainLight>("red");
    this.leftTurnLight = new Light<LeftTurnLight>("red");
  }
}
