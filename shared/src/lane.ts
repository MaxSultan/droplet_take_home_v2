import type { Car } from "./car.js";
import type { LaneType } from "./types.js";

export class Lane {
  readonly queue: Car[] = [];
  readonly crossings: Car[] = [];

  constructor(readonly type: LaneType) {}

  enqueue(car: Car): void {
    this.queue.push(car);
  }

  headOfQueue(): Car | undefined {
    return this.queue[0];
  }

  beginCrossing(deltaMs: number): Car | undefined {
    const car = this.queue.shift();
    if (!car) {
      return undefined;
    }
    car.crossingElapsedMs += deltaMs;
    this.crossings.push(car);
    return car;
  }

  advanceCrossings(deltaMs: number): void {
    for (let index = this.crossings.length - 1; index >= 0; index--) {
      const car = this.crossings[index];
      if (car === undefined) {
        continue;
      }
      car.crossingElapsedMs += deltaMs;
      if (car.isCrossingComplete()) {
        this.crossings.splice(index, 1);
      }
    }
  }
}
