import { Container } from "pixi.js";
import type { ApproachSnapshot } from "@traffic/shared";
import { LeftTurnTrafficLight } from "../lights/left-turn-traffic-light.js";
import { VerticalTrafficLight } from "../lights/vertical-traffic-light.js";
import { signalPlacementsForDirection } from "../lanes/lane-layout.js";

export class ApproachView {
  readonly container = new Container();
  private readonly mainLight = new VerticalTrafficLight();
  private readonly leftTurnLight = new LeftTurnTrafficLight();

  constructor(direction: ApproachSnapshot["direction"]) {
    const signals = signalPlacementsForDirection(direction);

    const leftMount = new Container();
    leftMount.position.set(signals.leftTurn.x, signals.leftTurn.y);
    leftMount.rotation = -signals.heading;
    leftMount.addChild(this.leftTurnLight.container);

    const mainMount = new Container();
    mainMount.position.set(signals.main.x, signals.main.y);
    mainMount.rotation = -signals.heading;
    mainMount.addChild(this.mainLight.container);

    this.container.addChild(leftMount, mainMount);
  }

  update(snapshot: ApproachSnapshot, phaseElapsedMs: number): void {
    this.mainLight.setState(snapshot.mainLight);
    this.leftTurnLight.setState(snapshot.leftTurnLight, phaseElapsedMs);
  }
}
