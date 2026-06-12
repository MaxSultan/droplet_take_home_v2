import { describe, expect, it } from "vitest";
import { Car } from "./car.js";
import { Lane } from "./lane.js";
import { clearanceMsForLane, crossingMsForLane } from "./simulation-config.js";

function testCar(id: number, length = 1) {
  return new Car(
    id,
    length,
    clearanceMsForLane(length, "straight"),
    crossingMsForLane(length, "straight"),
  );
}

describe("Lane", () => {
  it("preserves FIFO enqueue order", () => {
    const lane = new Lane("straight");
    const first = testCar(1);
    const second = testCar(2);
    const third = testCar(3);

    lane.enqueue(first);
    lane.enqueue(second);
    lane.enqueue(third);

    expect(lane.queue.map((car) => car.id)).toEqual([1, 2, 3]);
    expect(lane.queue[0]).toBe(first);
    expect(lane.queue[1]).toBe(second);
    expect(lane.queue[2]).toBe(third);
  });

  it("starts with no cars crossing", () => {
    const lane = new Lane("left");
    expect(lane.crossings).toEqual([]);
  });
});
