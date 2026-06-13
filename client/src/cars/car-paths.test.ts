import { describe, expect, it } from "vitest";
import { crossingPoint, queuePoint } from "./car-paths.js";
import { displayLength } from "./car-geometry.js";
import { computeQueueAlongPositions } from "./queue-layout.js";
import { TURN_OUTGOING } from "@traffic/shared";
import {
  incomingLaneCenter,
  outgoingTravelAngle,
  outgoingTurnLaneCenter,
} from "../lanes/lane-layout.js";
import {
  sampleTurnCurve,
  sampleTurnTangent,
  turnCurve,
  turnEntryPoint,
  turnMergePoint,
  turnOutgoingDirection,
} from "./turn-paths.js";
import { LEFT_TURN_APPROACH_DEPTH, LEFT_TURN_CORNER_PULL } from "../constants.js";

function pixiRotation(travelRadians: number): number {
  return travelRadians - Math.PI / 2;
}

describe("queue layout", () => {
  it("compresses long queues without overlapping positions", () => {
    const lengths = Array.from({ length: 10 }, () => 6.3);
    const along = computeQueueAlongPositions("North", lengths);
    expect(along).toHaveLength(10);

    for (let index = 1; index < along.length; index++) {
      const previous = along[index - 1];
      const current = along[index];
      if (previous === undefined || current === undefined) {
        continue;
      }
      const previousLength = displayLength(lengths[index - 1] ?? 1);
      const currentLength = displayLength(lengths[index] ?? 1);
      expect(Math.abs(current - previous)).toBeGreaterThanOrEqual(
        (previousLength + currentLength) / 2,
      );
    }
  });
});

describe("lane order", () => {
  it("places left lane driver-left of straight lanes for northbound traffic", () => {
    const left = incomingLaneCenter("North", 0);
    const straight = incomingLaneCenter("North", 1);
    expect(left).toBeGreaterThan(straight);
  });

  it("places left lane driver-left for southbound and eastbound traffic", () => {
    const southLeft = incomingLaneCenter("South", 0);
    const southStraight = incomingLaneCenter("South", 1);
    expect(southLeft).toBeLessThan(southStraight);

    const eastLeft = incomingLaneCenter("East", 0);
    const eastStraight = incomingLaneCenter("East", 1);
    expect(eastLeft).toBeGreaterThan(eastStraight);
  });

  it("places left lane driver-left for westbound traffic", () => {
    const left = incomingLaneCenter("West", 0);
    const straight = incomingLaneCenter("West", 1);
    expect(left).toBeLessThan(straight);
  });
});

describe("turn outgoing", () => {
  it("matches driver-left and driver-right turn destinations", () => {
    expect(TURN_OUTGOING.North).toEqual({ left: "East", right: "West" });
    expect(TURN_OUTGOING.South).toEqual({ left: "West", right: "East" });
    expect(TURN_OUTGOING.East).toEqual({ left: "South", right: "North" });
    expect(TURN_OUTGOING.West).toEqual({ left: "North", right: "South" });
  });

  it("builds bezier curves for each turn combination", () => {
    for (const direction of ["North", "South", "East", "West"] as const) {
      expect(turnCurve(direction, 0, "left").p0).toBeDefined();
      expect(turnCurve(direction, 3, "right").p3).toBeDefined();
      expect(turnOutgoingDirection(direction, "left")).toBe(TURN_OUTGOING[direction].left);
      expect(turnOutgoingDirection(direction, "right")).toBe(TURN_OUTGOING[direction].right);
    }
  });
});

describe("turn direction", () => {
  it("curves left-turn paths toward the driver's left", () => {
    const northLeft = sampleTurnCurve(turnCurve("North", 0, "left"), 0.5);
    expect(northLeft.x).toBeGreaterThan(incomingLaneCenter("North", 0));

    const southLeft = sampleTurnCurve(turnCurve("South", 0, "left"), 0.5);
    expect(southLeft.x).toBeLessThan(incomingLaneCenter("South", 0));

    const eastLeft = sampleTurnCurve(turnCurve("East", 0, "left"), 0.5);
    expect(eastLeft.y).toBeGreaterThan(incomingLaneCenter("East", 0));

    const westLeft = sampleTurnCurve(turnCurve("West", 0, "left"), 0.5);
    expect(westLeft.y).toBeLessThan(incomingLaneCenter("West", 0));
  });

  it("curves right-turn paths toward the driver's right", () => {
    const northRight = sampleTurnCurve(turnCurve("North", 3, "right"), 0.5);
    expect(northRight.x).toBeLessThan(incomingLaneCenter("North", 3));

    const southRight = sampleTurnCurve(turnCurve("South", 3, "right"), 0.5);
    expect(southRight.x).toBeGreaterThan(incomingLaneCenter("South", 3));

    const eastRight = sampleTurnCurve(turnCurve("East", 3, "right"), 0.5);
    expect(eastRight.y).toBeLessThan(incomingLaneCenter("East", 3));

    const westRight = sampleTurnCurve(turnCurve("West", 3, "right"), 0.5);
    expect(westRight.y).toBeGreaterThan(incomingLaneCenter("West", 3));
  });

  it("finishes westbound right turns on northbound outbound lanes", () => {
    const finished = crossingPoint("East", 3, "right", 1);
    expect(finished.y).toBeLessThan(incomingLaneCenter("East", 3));
    expect(finished.y).toBeLessThan(300);
    expect(turnOutgoingDirection("East", "right")).toBe("North");
  });
});

describe("turn merge", () => {
  it("ends left-turn arcs at the outbound merge point", () => {
    for (const direction of ["North", "South", "East", "West"] as const) {
      const end = sampleTurnCurve(turnCurve(direction, 0, "left"), 1);
      const merge = turnMergePoint(direction, "left");
      expect(end.x).toBeCloseTo(merge.x, 0);
      expect(end.y).toBeCloseTo(merge.y, 0);
    }
  });

  it("ends right-turn arcs at the outbound merge point", () => {
    for (const direction of ["North", "South", "East", "West"] as const) {
      const end = sampleTurnCurve(turnCurve(direction, 3, "right"), 1);
      const merge = turnMergePoint(direction, "right");
      expect(end.x).toBeCloseTo(merge.x, 0);
      expect(end.y).toBeCloseTo(merge.y, 0);
    }
  });

  it("finishes westbound left turn on the inner west-half southbound lane", () => {
    const southInner = outgoingTurnLaneCenter("South", "left");
    const merge = turnMergePoint("East", "left");
    expect(merge.x).toBeCloseTo(southInner, 0);
    expect(merge.x).toBeGreaterThan(262);
    expect(merge.x).toBeLessThan(300);
    expect(merge.y).toBeGreaterThan(300);

    const finished = crossingPoint("East", 0, "left", 1);
    expect(finished.x).toBeCloseTo(southInner, 0);
    expect(finished.y).toBeCloseTo(merge.y, 0);
  });

  it("finishes eastbound right turn on the west-half southbound curb lane", () => {
    const southCurb = outgoingTurnLaneCenter("South", "right");
    const southInner = outgoingTurnLaneCenter("South", "left");
    const merge = turnMergePoint("West", "right");
    expect(merge.x).toBeCloseTo(southCurb, 0);
    expect(merge.x).toBeLessThan(southInner);
    expect(merge.x).toBeLessThan(300);
    expect(merge.y).toBeGreaterThan(300);

    const finished = crossingPoint("West", 3, "right", 1);
    expect(finished.x).toBeCloseTo(southCurb, 0);
  });

  it("finishes eastbound left turn on northbound outbound lane", () => {
    const northInner = outgoingTurnLaneCenter("North", "left");
    const merge = turnMergePoint("West", "left");
    expect(merge.x).toBeCloseTo(northInner, 0);
    expect(merge.y).toBeLessThan(300);
    expect(merge.x).toBeGreaterThan(300);

    const finished = crossingPoint("West", 0, "left", 1);
    expect(finished.x).toBeCloseTo(northInner, 0);
    expect(finished.y).toBeCloseTo(merge.y, 0);
  });

  it("merges east left turns toward the west-half departure lane late in the arc", () => {
    const eastLate = crossingPoint("East", 0, "left", 0.75);
    expect(eastLate.x).toBeGreaterThanOrEqual(260);
    expect(eastLate.x).toBeLessThan(300);

    const westLate = crossingPoint("West", 0, "left", 0.75);
    expect(westLate.x).toBeGreaterThan(300);
  });

  it("finishes crossing in the correct outbound turn lane", () => {
    const southLeftMerge = turnMergePoint("South", "left");
    const westInnerLane = outgoingTurnLaneCenter("West", "left");
    expect(southLeftMerge.y).toBeCloseTo(westInnerLane, 0);
    expect(southLeftMerge.y).toBeLessThan(300);

    const southRightMerge = turnMergePoint("South", "right");
    const eastOuterLane = outgoingTurnLaneCenter("East", "right");
    expect(southRightMerge.y).toBeCloseTo(eastOuterLane, 0);

    const finished = crossingPoint("South", 0, "left", 1);
    expect(finished.y).toBeCloseTo(southLeftMerge.y, 0);
  });

  it("merges onto the outbound road half, not oncoming lanes", () => {
    const southboundEntry = turnEntryPoint("West", "right");
    expect(southboundEntry.x).toBeLessThan(300);
    expect(southboundEntry.x).toBeCloseTo(outgoingTurnLaneCenter("South", "right"), 0);

    const westboundEntry = turnEntryPoint("South", "left");
    expect(westboundEntry.y).toBeLessThan(300);

    const eastboundEntry = turnEntryPoint("North", "left");
    expect(eastboundEntry.y).toBeGreaterThan(300);
  });
});

describe("left turn curve symmetry", () => {
  it("uses the same approach depth for every left turn", () => {
    for (const direction of ["North", "South", "East", "West"] as const) {
      const curve = turnCurve(direction, 0, "left");
      const approach = approachTravelOffset(direction, curve.p0, curve.p1);
      expect(approach).toBeCloseTo(LEFT_TURN_APPROACH_DEPTH, 0);
    }
  });

  it("uses the same corner pull axis offset for every left turn", () => {
    for (const direction of ["North", "South", "East", "West"] as const) {
      const curve = turnCurve(direction, 0, "left");
      const outgoing = turnOutgoingDirection(direction, "left");
      const entry = turnEntryPoint(direction, "left");
      const pull = outgoingRetreatOffset(outgoing, curve.p2, entry);
      expect(pull).toBeGreaterThan(LEFT_TURN_CORNER_PULL - 24);
      expect(pull).toBeLessThan(LEFT_TURN_CORNER_PULL + 24);
    }
  });

  it("follows curve tangent on all left turn approaches", () => {
    for (const direction of ["North", "South", "East", "West"] as const) {
      const arcProgress = 0.65;
      const curve = turnCurve(direction, 0, "left");
      const tangent = sampleTurnTangent(curve, arcProgress);
      const point = crossingPoint(direction, 0, "left", arcProgress);
      const expected = pixiRotation(Math.atan2(tangent.y, tangent.x));
      expect(Math.abs(point.rotation - expected)).toBeLessThan(0.05);
    }
  });
});

function approachTravelOffset(
  direction: "North" | "South" | "East" | "West",
  p0: { x: number; y: number },
  p1: { x: number; y: number },
): number {
  switch (direction) {
    case "North":
    case "South":
      return Math.abs(p1.y - p0.y);
    case "East":
    case "West":
      return Math.abs(p1.x - p0.x);
  }
}

function outgoingRetreatOffset(
  outgoing: ReturnType<typeof turnOutgoingDirection>,
  p2: { x: number; y: number },
  p3: { x: number; y: number },
): number {
  switch (outgoing) {
    case "North":
    case "South":
      return Math.abs(p3.y - p2.y);
    case "East":
    case "West":
      return Math.abs(p3.x - p2.x);
  }
}

describe("turn rotation", () => {
  it("follows curve tangent during left turn arc", () => {
    const arcProgress = 0.65;
    const curve = turnCurve("North", 0, "left");
    const tangent = sampleTurnTangent(curve, arcProgress);
    const point = crossingPoint("North", 0, "left", arcProgress);
    const expected = pixiRotation(Math.atan2(tangent.y, tangent.x));
    expect(Math.abs(point.rotation - expected)).toBeLessThan(0.05);
  });

  it("points toward outbound travel at end of left turn arc", () => {
    for (const direction of ["North", "South", "East", "West"] as const) {
      const curve = turnCurve(direction, 0, "left");
      const tangent = sampleTurnTangent(curve, 0.95);
      const travel = outgoingTravelAngle(turnOutgoingDirection(direction, "left"));
      const tangentAngle = Math.atan2(tangent.y, tangent.x);
      let delta = tangentAngle - travel;
      while (delta > Math.PI) {
        delta -= Math.PI * 2;
      }
      while (delta < -Math.PI) {
        delta += Math.PI * 2;
      }
      expect(Math.abs(delta)).toBeLessThan(0.5);
    }
  });
});

describe("queue points", () => {
  it("spaces cars using display length", () => {
    const first = queuePoint("West", 1, 0, [1]);
    const second = queuePoint("West", 1, 1, [1, 1]);
    const spacing = Math.hypot(second.x - first.x, second.y - first.y);
    expect(spacing).toBeGreaterThanOrEqual(displayLength(1) + 1);
  });
});
