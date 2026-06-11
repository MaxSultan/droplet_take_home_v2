import { Container } from "pixi.js";
import type { LaneType } from "@traffic/shared";
import { LaneArrow } from "./lane-arrow.js";

const LANE_TYPES: readonly LaneType[] = ["left", "straight", "straight", "right"];

export class LaneRowView {
  readonly container = new Container();
  private readonly arrows: LaneArrow[];

  constructor(placements: ReadonlyArray<{ x: number; y: number; rotation: number }>) {
    this.arrows = placements.map((placement, index) => {
      const laneType = LANE_TYPES[index];
      if (!laneType) {
        throw new Error(`Missing lane type for index ${index}`);
      }
      const arrow = new LaneArrow(laneType);
      arrow.container.position.set(placement.x, placement.y);
      arrow.container.rotation = placement.rotation;
      this.container.addChild(arrow.container);
      return arrow;
    });
  }

  setPermissions(permissions: ReadonlyArray<"denied" | "permitted" | "flashing">): void {
    for (const [index, arrow] of this.arrows.entries()) {
      const permission = permissions[index];
      if (permission) {
        arrow.setPermission(permission);
      }
    }
  }
}
