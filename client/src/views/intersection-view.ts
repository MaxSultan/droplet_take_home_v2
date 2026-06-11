import { Container, Text } from "pixi.js";
import type { DirectionType, IntersectionSnapshot } from "@traffic/shared";
import { lanePlacementsForDirection } from "../lanes/lane-layout.js";
import { LaneRowView } from "../lanes/lane-row-view.js";
import { ApproachView } from "./approach-view.js";
import { RoadView } from "./road-view.js";

const DIRECTIONS: readonly DirectionType[] = ["North", "South", "East", "West"];

export class IntersectionView {
  readonly container = new Container();
  private readonly approaches = new Map<DirectionType, ApproachView>();
  private readonly laneRows = new Map<DirectionType, LaneRowView>();
  private readonly phaseText: Text;

  constructor() {
    this.container.addChild(new RoadView().container);

    for (const direction of DIRECTIONS) {
      const approach = new ApproachView(direction);
      this.approaches.set(direction, approach);
      this.container.addChild(approach.container);
    }

    for (const direction of DIRECTIONS) {
      const lanes = new LaneRowView(direction, lanePlacementsForDirection(direction));
      this.laneRows.set(direction, lanes);
      this.container.addChild(lanes.container);
    }

    this.phaseText = new Text({
      text: "",
      style: { fill: 0xffffff, fontSize: 14 },
    });
    this.phaseText.position.set(10, 10);
    this.container.addChild(this.phaseText);
  }

  render(snapshot: IntersectionSnapshot): void {
    this.phaseText.text = `${snapshot.phaseLabel} (${Math.round(snapshot.phaseElapsedMs / 1000)}s)`;

    for (const approach of snapshot.approaches) {
      const view = this.approaches.get(approach.direction);
      view?.update(approach, snapshot.phaseElapsedMs);

      const lanes = this.laneRows.get(approach.direction);
      const straightPermitted = approach.mainLight === "green";
      const leftPermitted = approach.leftTurnLight === "green";
      const leftFlashing = approach.leftTurnLight === "flashing_orange";
      const leftPermission = leftFlashing ? "flashing" : leftPermitted ? "permitted" : "denied";

      lanes?.setPermissions([
        leftPermission,
        straightPermitted ? "permitted" : "denied",
        straightPermitted ? "permitted" : "denied",
        "denied",
      ]);
      lanes?.updateCars(approach.lanes);
    }
  }
}
