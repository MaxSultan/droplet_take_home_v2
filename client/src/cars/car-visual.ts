import { Container, Graphics } from "pixi.js";
import { CAR_COLOR, CAR_WAITING_COLOR, LANE_WIDTH } from "../constants.js";
import { displayLength } from "./car-geometry.js";

export class CarVisual {
  readonly container = new Container();
  private readonly body = new Graphics();
  private waiting = false;

  constructor() {
    this.container.addChild(this.body);
  }

  draw(length: number, waiting: boolean): void {
    this.waiting = waiting;
    const height = displayLength(length);
    const width = LANE_WIDTH - 2;
    this.body.clear();
    this.body
      .rect(-width / 2, -height / 2, width, height)
      .fill(waiting ? CAR_WAITING_COLOR : CAR_COLOR);
  }

  setTransform(x: number, y: number, rotation: number, length: number, waiting = false): void {
    this.container.position.set(x, y);
    this.container.rotation = rotation;
    this.draw(length, waiting);
  }
}
