import { Container, Graphics } from "pixi.js";
import type { LeftTurnLight } from "@traffic/shared";
import { BULB_RADIUS, LIGHT_HOUSING } from "../constants.js";
import { DIM_LIGHT_COLORS, LIGHT_COLORS } from "./light-colors.js";

export type TurnDirection = "left" | "right";

const FLASH_INTERVAL_MS = 500;

export class TurnArrowLight {
  readonly container = new Container();
  private readonly bulb = new Graphics();
  private readonly arrow = new Graphics();

  constructor(private readonly turnDirection: TurnDirection) {
    const housing = new Graphics();
    housing
      .roundRect(-BULB_RADIUS - 4, -BULB_RADIUS - 4, BULB_RADIUS * 2 + 8, BULB_RADIUS * 2 + 8, 4)
      .fill(LIGHT_HOUSING);
    this.container.addChild(housing, this.bulb, this.arrow);
    this.drawArrow();
    this.setState("red");
  }

  setState(state: LeftTurnLight, elapsedMs = 0): void {
    const active = this.resolveActive(state, elapsedMs);
    const bulbColor = this.resolveBulbColor(state, active);
    this.drawBulb(bulbColor, active);
    this.arrow.alpha = active ? 1 : 0.35;
  }

  private resolveActive(state: LeftTurnLight, elapsedMs: number): boolean {
    if (state === "flashing_orange") {
      return Math.floor(elapsedMs / FLASH_INTERVAL_MS) % 2 === 0;
    }
    return true;
  }

  private resolveBulbColor(state: LeftTurnLight, active: boolean): number {
    if (state === "flashing_orange") {
      return active ? LIGHT_COLORS.flashing_orange : DIM_LIGHT_COLORS.yellow;
    }
    if (state === "red" || state === "yellow" || state === "green") {
      return active ? LIGHT_COLORS[state] : DIM_LIGHT_COLORS[state];
    }
    return DIM_LIGHT_COLORS.red;
  }

  private drawBulb(color: number, lit: boolean): void {
    this.bulb.clear();
    this.bulb.circle(0, 0, BULB_RADIUS).fill(lit ? color : DIM_LIGHT_COLORS.red);
  }

  private drawArrow(): void {
    this.arrow.clear();
    const shaft = this.turnDirection === "left" ? -1 : 1;
    this.arrow
      .moveTo(shaft * 2, 0)
      .lineTo(shaft * -5, -4)
      .lineTo(shaft * -5, -1)
      .lineTo(shaft * -2, -1)
      .lineTo(shaft * -2, 1)
      .lineTo(shaft * -5, 1)
      .lineTo(shaft * -5, 4)
      .closePath()
      .fill(0x111111);
  }
}
