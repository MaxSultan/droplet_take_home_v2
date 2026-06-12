import { Container, Graphics } from "pixi.js";
import {
  CANVAS_SIZE,
  GRASS_COLOR,
  LANE_LINE_COLOR,
  MEDIAN_COLOR,
  ROAD_CENTER,
  ROAD_COLOR,
  ROAD_HALF_WIDTH,
} from "../constants.js";
import {
  INTERSECTION_END,
  INTERSECTION_START,
  laneStripes,
  medianRects,
  outgoingLaneStripes,
  roadEdgeStripes,
  stopLines,
  type LaneStripe,
} from "../lanes/lane-layout.js";

const DASH_LENGTH = 10;
const DASH_GAP = 8;
const LINE_WIDTH = 1.5;
const STOP_LINE_WIDTH = 3;

export class RoadView {
  readonly container = new Container();

  constructor() {
    this.container.addChild(
      this.createGrass(),
      this.createAsphalt(),
      this.createMedians(),
      this.createMarkings(),
    );
  }

  private createGrass(): Graphics {
    const grass = new Graphics();
    grass.rect(0, 0, CANVAS_SIZE, CANVAS_SIZE).fill(GRASS_COLOR);
    return grass;
  }

  private createAsphalt(): Graphics {
    const road = new Graphics();
    const incomingTint = ROAD_COLOR;
    const outgoingTint = 0x424242;

    road
      .rect(ROAD_CENTER - ROAD_HALF_WIDTH, 0, ROAD_HALF_WIDTH * 2, CANVAS_SIZE)
      .fill(incomingTint);
    road
      .rect(0, ROAD_CENTER - ROAD_HALF_WIDTH, CANVAS_SIZE, ROAD_HALF_WIDTH * 2)
      .fill(incomingTint);
    road
      .rect(INTERSECTION_START, INTERSECTION_START, ROAD_HALF_WIDTH * 2, ROAD_HALF_WIDTH * 2)
      .fill(incomingTint);

    road.rect(ROAD_CENTER, 0, ROAD_HALF_WIDTH, INTERSECTION_START).fill(outgoingTint);
    road
      .rect(ROAD_CENTER, INTERSECTION_END, ROAD_HALF_WIDTH, CANVAS_SIZE - INTERSECTION_END)
      .fill(outgoingTint);
    road
      .rect(0, ROAD_CENTER - ROAD_HALF_WIDTH, INTERSECTION_START, ROAD_HALF_WIDTH)
      .fill(outgoingTint);
    road
      .rect(INTERSECTION_END, ROAD_CENTER, CANVAS_SIZE - INTERSECTION_END, ROAD_HALF_WIDTH)
      .fill(outgoingTint);

    return road;
  }

  private createMedians(): Graphics {
    const medians = new Graphics();
    for (const rect of medianRects()) {
      medians.rect(rect.x, rect.y, rect.width, rect.height).fill(MEDIAN_COLOR);
    }
    return medians;
  }

  private createMarkings(): Graphics {
    const markings = new Graphics();
    const stopLineSet = new Set(
      stopLines().map((line) => `${line.axis}:${line.position}:${line.start}:${line.end}`),
    );
    const stripes = [
      ...roadEdgeStripes(),
      ...laneStripes(),
      ...outgoingLaneStripes(),
      ...stopLines(),
    ];
    for (const stripe of stripes) {
      const key = `${stripe.axis}:${stripe.position}:${stripe.start}:${stripe.end}`;
      const width = stopLineSet.has(key) ? STOP_LINE_WIDTH : LINE_WIDTH;
      this.drawStripe(markings, stripe, width);
    }
    return markings;
  }

  private drawStripe(graphics: Graphics, stripe: LaneStripe, width: number): void {
    if (stripe.dashed) {
      this.drawDashedStripe(graphics, stripe, width);
      return;
    }
    this.drawSolidStripe(graphics, stripe, width);
  }

  private drawSolidStripe(graphics: Graphics, stripe: LaneStripe, width: number): void {
    if (stripe.axis === "y") {
      graphics
        .moveTo(stripe.position, stripe.start)
        .lineTo(stripe.position, stripe.end)
        .stroke({ width, color: LANE_LINE_COLOR });
      return;
    }
    graphics
      .moveTo(stripe.start, stripe.position)
      .lineTo(stripe.end, stripe.position)
      .stroke({ width, color: LANE_LINE_COLOR });
  }

  private drawDashedStripe(graphics: Graphics, stripe: LaneStripe, width: number): void {
    const length = stripe.end - stripe.start;
    const direction = length >= 0 ? 1 : -1;
    const total = Math.abs(length);
    let traveled = 0;
    let drawing = true;

    while (traveled < total) {
      const segment = drawing ? DASH_LENGTH : DASH_GAP;
      const next = Math.min(traveled + segment, total);
      const from = stripe.start + traveled * direction;
      const to = stripe.start + next * direction;

      if (drawing) {
        if (stripe.axis === "y") {
          graphics
            .moveTo(stripe.position, from)
            .lineTo(stripe.position, to)
            .stroke({ width, color: LANE_LINE_COLOR });
        } else {
          graphics
            .moveTo(from, stripe.position)
            .lineTo(to, stripe.position)
            .stroke({ width, color: LANE_LINE_COLOR });
        }
      }

      traveled = next;
      drawing = !drawing;
    }
  }
}
