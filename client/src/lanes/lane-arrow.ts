import { Container, Graphics } from "pixi.js";
import type { LaneType } from "@traffic/shared";
import { ARROW_DEFAULT, ARROW_FLASHING, ARROW_PERMITTED } from "../constants.js";

export type LanePermission = "denied" | "permitted" | "flashing";

export class LaneArrow {
  readonly container = new Container();
  private readonly arrow = new Graphics();
  private permission: LanePermission = "denied";

  constructor(private readonly laneType: LaneType) {
    this.container.scale.set(1.25);
    this.container.addChild(this.arrow);
    this.redraw();
  }

  setPermission(permission: LanePermission): void {
    if (this.permission === permission) {
      return;
    }
    this.permission = permission;
    this.redraw();
  }

  private redraw(): void {
    const color =
      this.permission === "permitted"
        ? ARROW_PERMITTED
        : this.permission === "flashing"
          ? ARROW_FLASHING
          : ARROW_DEFAULT;

    this.arrow.clear();
    this.drawArrowShape(color);
  }

  private drawArrowShape(color: number): void {
    switch (this.laneType) {
      case "left":
        this.arrow
          .moveTo(-2, -3)
          .lineTo(8, 0)
          .lineTo(-2, 3)
          .lineTo(-2, 1)
          .lineTo(2, 1)
          .lineTo(2, -1)
          .lineTo(-2, -1)
          .closePath()
          .fill(color);
        break;
      case "straight":
        this.arrow
          .moveTo(-3, 2)
          .lineTo(0, 8)
          .lineTo(3, 2)
          .lineTo(1, 2)
          .lineTo(1, -4)
          .lineTo(-1, -4)
          .lineTo(-1, 2)
          .closePath()
          .fill(color);
        break;
      case "right":
        this.arrow
          .moveTo(2, -3)
          .lineTo(-8, 0)
          .lineTo(2, 3)
          .lineTo(2, 1)
          .lineTo(-2, 1)
          .lineTo(-2, -1)
          .lineTo(2, -1)
          .closePath()
          .fill(color);
        break;
    }
  }
}
