import { Container, Graphics } from "pixi.js";
import type { LeftTurnLight } from "@traffic/shared";
import { BULB_RADIUS, BULB_SPACING, LIGHT_HOUSING } from "../constants.js";
import { DIM_LIGHT_COLORS, LIGHT_COLORS } from "./light-colors.js";

const BULB_ORDER: readonly ("red" | "yellow" | "green")[] = ["red", "yellow", "green"];

export class LeftTurnTrafficLight {
  readonly container = new Container();
  private readonly bulbs = new Map<(typeof BULB_ORDER)[number], Graphics>();
  private readonly arrow = new Graphics();

  constructor() {
    const housing = new Graphics();
    const housingHeight = BULB_SPACING * 2 + BULB_RADIUS * 2 + 8;
    housing
      .roundRect(-BULB_RADIUS - 4, -housingHeight / 2, BULB_RADIUS * 2 + 8, housingHeight, 4)
      .fill(LIGHT_HOUSING);
    this.container.addChild(housing);

    for (const [index, color] of BULB_ORDER.entries()) {
      const bulb = new Graphics();
      bulb.position.y = (index - 1) * BULB_SPACING;
      this.drawBulb(bulb, color, false);
      this.bulbs.set(color, bulb);
      this.container.addChild(bulb);
    }

    this.container.addChild(this.arrow);
    this.drawArrow();
    this.setState("red");
  }

  setState(state: LeftTurnLight): void {
    for (const color of BULB_ORDER) {
      const bulb = this.bulbs.get(color);
      if (!bulb) {
        continue;
      }
      const isActive = color === state;
      this.drawBulb(bulb, color, isActive, isActive ? LIGHT_COLORS[state] : undefined);
    }
    this.arrow.alpha = 1;
  }

  private drawBulb(
    bulb: Graphics,
    color: (typeof BULB_ORDER)[number],
    active: boolean,
    overrideColor?: number,
  ): void {
    bulb.clear();
    const fill = active ? (overrideColor ?? LIGHT_COLORS[color]) : DIM_LIGHT_COLORS[color];
    bulb.circle(0, 0, BULB_RADIUS).fill(fill);
  }

  private drawArrow(): void {
    this.arrow.clear();
    this.arrow
      .moveTo(2, 0)
      .lineTo(-5, -4)
      .lineTo(-5, -1)
      .lineTo(-2, -1)
      .lineTo(-2, 1)
      .lineTo(-5, 1)
      .lineTo(-5, 4)
      .closePath()
      .fill(0x111111);
  }
}
