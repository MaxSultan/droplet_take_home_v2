export type CarSnapshot = {
  id: number;
  length: number;
  crossingMs: number;
  crossingElapsedMs: number;
};

export class Car {
  crossingElapsedMs = 0;

  constructor(
    readonly id: number,
    readonly length: number,
    readonly clearanceMs: number,
    readonly crossingMs: number,
  ) {}

  isCrossingComplete(): boolean {
    return this.crossingElapsedMs >= this.crossingMs;
  }

  toSnapshot(): CarSnapshot {
    return {
      id: this.id,
      length: this.length,
      crossingMs: this.crossingMs,
      crossingElapsedMs: this.crossingElapsedMs,
    };
  }
}
