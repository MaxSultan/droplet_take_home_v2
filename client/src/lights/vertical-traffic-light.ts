import { Container, Graphics } from "pixi.js";
import type { MainLight } from "@traffic/shared";
import { BULB_RADIUS, BULB_SPACING, LIGHT_HOUSING } from "../constants.js";
import { DIM_LIGHT_COLORS, LIGHT_COLORS } from "./light-colors.js";

const BULB_ORDER: readonly MainLight[] = ["red", "yellow", "green"];

export class VerticalTrafficLight {
  readonly container = new Container();
  private readonly bulbs = new Map<MainLight, Graphics>();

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
  }

  setState(state: MainLight): void {
    for (const color of BULB_ORDER) {
      const bulb = this.bulbs.get(color);
      if (bulb) {
        this.drawBulb(bulb, color, color === state);
      }
    }
  }

  private drawBulb(bulb: Graphics, color: MainLight, active: boolean): void {
    bulb.clear();
    bulb.circle(0, 0, BULB_RADIUS).fill(active ? LIGHT_COLORS[color] : DIM_LIGHT_COLORS[color]);
  }
}
