import type { Car } from "./car.js";
import type { LaneType } from "./types.js";

export class Lane {
  readonly queue: Car[] = [];
  readonly crossings: Car[] = [];

  constructor(readonly type: LaneType) {}

  enqueue(car: Car): void {
    this.queue.push(car);
  }
}
