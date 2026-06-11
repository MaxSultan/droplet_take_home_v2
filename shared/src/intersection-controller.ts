import type { Intersection, IntersectionSnapshot } from "./intersection.js";
import type { Phase } from "./phase.js";

export class IntersectionController {
  private phaseIndex = 0;
  private phaseElapsedMs = 0;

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

  tick(deltaMs: number): IntersectionSnapshot {
    this.phaseElapsedMs += deltaMs;

    if (this.phaseElapsedMs >= this.currentPhase.durationMs) {
      this.phaseElapsedMs = 0;
      this.phaseIndex = (this.phaseIndex + 1) % this.phases.length;
      this.applyPhase(this.currentPhase);
    }

    return this.intersection.snapshot(this.currentPhase.label, this.phaseElapsedMs);
  }

  private applyPhase(phase: Phase): void {
    for (const approach of this.intersection.approaches) {
      const lights = phase.lights[approach.direction];
      approach.mainLight.updateState(lights.main);
      approach.leftTurnLight.updateState(lights.left);
    }
  }
}
