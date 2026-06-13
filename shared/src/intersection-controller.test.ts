import { describe, expect, it } from "vitest";
import { DEFAULT_PHASES } from "./phase.js";
import { Intersection } from "./intersection.js";
import { IntersectionController } from "./intersection-controller.js";

describe("IntersectionController", () => {
  it("advances to the next phase after duration elapses", () => {
    const controller = new IntersectionController(new Intersection(), DEFAULT_PHASES);
    controller.tick(0);
    const first = controller.snapshot();

    expect(first.phaseLabel).toBe("NS_GREEN_STRAIGHT");
    expect(first.approaches.find((a) => a.direction === "North")?.mainLight).toBe("green");

    controller.tick(15_000);
    const second = controller.snapshot();

    expect(second.phaseLabel).toBe("NS_YELLOW_STRAIGHT");
  });

  it("applies light states for the active straight phase", () => {
    const controller = new IntersectionController(new Intersection(), DEFAULT_PHASES);
    controller.tick(0);
    controller.tick(1);
    const snapshot = controller.snapshot();

    const north = snapshot.approaches.find((a) => a.direction === "North");
    expect(north?.mainLight).toBe("green");
    expect(north?.leftTurnLight).toBe("red");
    expect(snapshot.approaches.find((a) => a.direction === "East")?.mainLight).toBe("red");
  });

  it("enters ALL_RED between straight and left-turn phases", () => {
    const controller = new IntersectionController(new Intersection(), DEFAULT_PHASES);
    controller.tick(15_000);
    controller.tick(4_000);
    controller.tick(0);
    const snapshot = controller.snapshot();

    expect(snapshot.phaseLabel).toBe("ALL_RED");
    for (const approach of snapshot.approaches) {
      expect(approach.mainLight).toBe("red");
      expect(approach.leftTurnLight).toBe("red");
    }
  });

  it("keeps straight lights red during the left-turn phase", () => {
    const controller = new IntersectionController(new Intersection(), DEFAULT_PHASES);
    controller.tick(15_000);
    controller.tick(4_000);
    controller.tick(3_000);
    controller.tick(0);
    const snapshot = controller.snapshot();

    expect(snapshot.phaseLabel).toBe("NS_GREEN_LEFT");

    const north = snapshot.approaches.find((a) => a.direction === "North");
    expect(north?.mainLight).toBe("red");
    expect(north?.leftTurnLight).toBe("green");
  });
});
