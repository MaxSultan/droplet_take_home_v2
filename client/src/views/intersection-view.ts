import { Container, Text } from "pixi.js";
import type { DirectionType, IntersectionSnapshot } from "@traffic/shared";
import { CarTrafficController } from "../cars/car-traffic-controller.js";
import { ApproachView } from "./approach-view.js";
import { RoadView } from "./road-view.js";

const DIRECTIONS: readonly DirectionType[] = ["North", "South", "East", "West"];

export class IntersectionView {
  readonly container = new Container();
  readonly carTraffic = new CarTrafficController();
  private readonly approaches = new Map<DirectionType, ApproachView>();
  private readonly phaseText: Text;
  private latestSnapshot: IntersectionSnapshot | null = null;

  constructor() {
    this.container.addChild(new RoadView().container);
    this.container.addChild(this.carTraffic.container);

    for (const direction of DIRECTIONS) {
      const approach = new ApproachView(direction);
      this.approaches.set(direction, approach);
      this.container.addChild(approach.container);
    }

    this.phaseText = new Text({
      text: "",
      style: { fill: 0xffffff, fontSize: 14 },
    });
    this.phaseText.position.set(10, 10);
    this.container.addChild(this.phaseText);
  }

  render(snapshot: IntersectionSnapshot): void {
    this.latestSnapshot = snapshot;
    this.updatePhaseText();

    for (const approach of snapshot.approaches) {
      const view = this.approaches.get(approach.direction);
      view?.update(approach, snapshot.phaseElapsedMs);
    }

    this.carTraffic.syncSnapshot(snapshot);
  }

  private updatePhaseText(): void {
    if (!this.latestSnapshot) {
      return;
    }

    const phase = `${this.latestSnapshot.phaseLabel} (${Math.round(this.latestSnapshot.phaseElapsedMs / 1000)}s)`;
    this.phaseText.text = phase;
  }

  tick(deltaMs: number): void {
    if (!this.latestSnapshot) {
      return;
    }

    this.carTraffic.tick(deltaMs, this.latestSnapshot);
  }
}
