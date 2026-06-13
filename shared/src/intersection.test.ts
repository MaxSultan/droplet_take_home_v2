import { describe, expect, it } from "vitest";
import { Car } from "./car.js";
import { Intersection } from "./intersection.js";
import { clearanceMsForLane, crossingMsForLane } from "./simulation-config.js";

describe("Intersection snapshot", () => {
  it("includes lane queues and crossings in each approach", () => {
    const intersection = new Intersection();
    const north = intersection.approaches[0];
    const lane = north?.lanes[1];
    if (!lane) {
      throw new Error("North straight lane missing");
    }

    const queued = new Car(1, 2, clearanceMsForLane("straight"), crossingMsForLane("straight"));
    const crossing = new Car(2, 3, clearanceMsForLane("straight"), crossingMsForLane("straight"));
    lane.enqueue(crossing);
    lane.beginCrossing(500);
    lane.enqueue(queued);

    const snapshot = intersection.snapshot("NS_GREEN_STRAIGHT", 1_000);
    const northSnapshot = snapshot.approaches.find((approach) => approach.direction === "North");

    expect(northSnapshot?.lanes).toHaveLength(4);
    expect(northSnapshot?.lanes[1]?.queue).toEqual([
      {
        id: 1,
        length: 2,
        crossingMs: crossingMsForLane("straight"),
        crossingElapsedMs: 0,
      },
    ]);
    expect(northSnapshot?.lanes[1]?.crossings).toEqual([
      {
        id: 2,
        length: 3,
        crossingMs: crossingMsForLane("straight"),
        crossingElapsedMs: 500,
      },
    ]);
  });
});
