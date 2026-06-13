import type { Intersection, IntersectionSnapshot } from "./intersection.js";
import type { Phase } from "./phase.js";

export class IntersectionController {
  private phaseIndex = 0;
  private elapsedMs = 0;

  constructor(
    readonly intersection: Intersection,
    private readonly phases: readonly Phase[],
  ) {
    this.applyPhase(this.currentPhase);
  }

  get currentPhase(): Phase {
    const phase = this.phases[this.phaseIndex];
    if (!phase) {
      throw new Error("No phases configured");
    }
    return phase;
  }

  get phaseElapsedMs(): number {
    return this.elapsedMs;
  }

  get phaseRemainingMs(): number {
    return this.currentPhase.durationMs - this.elapsedMs;
  }

  tick(deltaMs: number): void {
    this.elapsedMs += deltaMs;

    if (this.elapsedMs >= this.currentPhase.durationMs) {
      this.elapsedMs = 0;
      this.phaseIndex = (this.phaseIndex + 1) % this.phases.length;
      this.applyPhase(this.currentPhase);
    }
  }

  snapshot(): IntersectionSnapshot {
    return this.intersection.snapshot(this.currentPhase.label, this.elapsedMs);
  }

  private applyPhase(phase: Phase): void {
    for (const approach of this.intersection.approaches) {
      const lights = phase.lights[approach.direction];
      approach.mainLight.updateState(lights.main);
      approach.leftTurnLight.updateState(lights.left);
    }
  }
}
