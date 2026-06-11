import { Container } from "pixi.js";
import type { DirectionType, LaneSnapshot, LaneType } from "@traffic/shared";
import { LaneArrow } from "./lane-arrow.js";
import { LaneCarsView } from "./lane-cars-view.js";
import type { LanePlacement } from "./lane-layout.js";

const LANE_TYPES: readonly LaneType[] = ["left", "straight", "straight", "right"];

export class LaneRowView {
  readonly container = new Container();
  private readonly arrows: LaneArrow[];
  private readonly carsView = new LaneCarsView();
  private readonly placements: readonly LanePlacement[];

  constructor(
    private readonly direction: DirectionType,
    placements: readonly LanePlacement[],
  ) {
    this.placements = placements;
    this.container.addChild(this.carsView.graphics);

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

  updateCars(lanes: readonly LaneSnapshot[]): void {
    this.carsView.render(this.direction, lanes, this.placements);
  }
}
