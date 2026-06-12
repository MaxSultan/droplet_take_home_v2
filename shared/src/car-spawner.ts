import { Car } from "./car.js";
import type { Intersection } from "./intersection.js";
import type { CarEnqueuedEvent } from "./socket-events.js";
import {
  clearanceMsForLane,
  crossingMsForLane,
  DEFAULT_SPAWN_CONFIG,
  MAX_CAR_LENGTH_INCHES,
  MIN_CAR_LENGTH_INCHES,
  scaleRealLengthToModel,
  type SpawnConfig,
} from "./simulation-config.js";

export class CarSpawner {
  private msUntilSpawn = 0;
  private nextCarId = 1;

  constructor(
    private readonly config: SpawnConfig = DEFAULT_SPAWN_CONFIG,
    private readonly random: () => number = Math.random,
  ) {
    this.msUntilSpawn = this.randomSpawnDelay();
  }

  tick(deltaMs: number, intersection: Intersection): CarEnqueuedEvent[] {
    this.msUntilSpawn -= deltaMs;
    if (this.msUntilSpawn > 0) {
      return [];
    }

    const event = this.spawnCar(intersection);
    this.msUntilSpawn = this.randomSpawnDelay();
    return event === null ? [] : [event];
  }

  private randomSpawnDelay(): number {
    const range = this.config.maxIntervalMs - this.config.minIntervalMs;
    return this.config.minIntervalMs + this.random() * range;
  }

  private spawnCar(intersection: Intersection): CarEnqueuedEvent | null {
    const approachIndex = Math.floor(this.random() * intersection.approaches.length);
    const approach = intersection.approaches[approachIndex];
    if (!approach) {
      return null;
    }

    const laneIndex = Math.floor(this.random() * approach.lanes.length);
    const lane = approach.lanes[laneIndex];
    if (!lane) {
      return null;
    }

    const inchRange = MAX_CAR_LENGTH_INCHES - MIN_CAR_LENGTH_INCHES;
    const inches = MIN_CAR_LENGTH_INCHES + this.random() * inchRange;
    const length = scaleRealLengthToModel(inches);
    const clearanceMs = clearanceMsForLane(length, lane.type);
    const crossingMs = crossingMsForLane(length, lane.type);
    const car = new Car(this.nextCarId++, length, clearanceMs, crossingMs);
    lane.enqueue(car);

    return {
      carId: car.id,
      direction: approach.direction,
      laneIndex,
      laneType: lane.type,
      length: car.length,
      crossingMs: car.crossingMs,
    };
  }
}
