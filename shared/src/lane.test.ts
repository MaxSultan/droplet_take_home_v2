import { describe, expect, it } from "vitest";
import { Car } from "./car.js";
import { Lane } from "./lane.js";

describe("Lane", () => {
  it("preserves FIFO enqueue order", () => {
    const lane = new Lane("straight");
    const first = new Car(1, 1, 500);
    const second = new Car(2, 1, 500);
    const third = new Car(3, 1, 500);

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
