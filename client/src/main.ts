import { Application, Container, Graphics, Text } from "pixi.js";
import { io } from "socket.io-client";
import type {
  DirectionType,
  IntersectionSnapshot,
  LeftTurnLight,
  MainLight,
} from "@traffic/shared";

const LIGHT_COLORS: Record<MainLight | LeftTurnLight, number> = {
  red: 0xe74c3c,
  yellow: 0xf1c40f,
  green: 0x2ecc71,
  flashing_orange: 0xe67e22,
};

const app = new Application();
await app.init({
  width: 600,
  height: 600,
  backgroundColor: 0x2d3436,
  antialias: true,
});

const mount = document.getElementById("app");
const status = document.getElementById("status");
if (!mount || !status) {
  throw new Error("Missing mount elements");
}

mount.appendChild(app.canvas);

const scene = new Container();
app.stage.addChild(scene);

const road = new Graphics();
road.rect(250, 0, 100, 600).fill(0x636e72);
road.rect(0, 250, 600, 100).fill(0x636e72);
scene.addChild(road);

const phaseText = new Text({
  text: "",
  style: { fill: 0xffffff, fontSize: 14 },
});
phaseText.position.set(10, 10);
scene.addChild(phaseText);

type LightGraphics = { main: Graphics; left: Graphics };

const lightsByDirection = new Map<string, LightGraphics>();

for (const direction of ["North", "South", "East", "West"] as const) {
  const group = new Container();
  const main = new Graphics().circle(0, 0, 10).fill(LIGHT_COLORS.red);
  const left = new Graphics().circle(0, 0, 8).fill(LIGHT_COLORS.red);
  main.position.set(-14, 0);
  left.position.set(14, 0);
  group.addChild(main, left);

  const positions: Record<DirectionType, { x: number; y: number }> = {
    North: { x: 300, y: 60 },
    South: { x: 300, y: 540 },
    East: { x: 540, y: 300 },
    West: { x: 60, y: 300 },
  };
  const pos = positions[direction];
  group.position.set(pos.x, pos.y);
  scene.addChild(group);
  lightsByDirection.set(direction, { main, left });
}

function renderSnapshot(snapshot: IntersectionSnapshot): void {
  phaseText.text = `${snapshot.phaseLabel} (${Math.round(snapshot.phaseElapsedMs / 1000)}s)`;

  for (const approach of snapshot.approaches) {
    const lights = lightsByDirection.get(approach.direction);
    if (!lights) continue;

    lights.main.clear();
    lights.main.circle(0, 0, 10).fill(LIGHT_COLORS[approach.mainLight]);
    lights.left.clear();
    lights.left.circle(0, 0, 8).fill(LIGHT_COLORS[approach.leftTurnLight]);
  }
}

const socket = io();

socket.on("connect", () => {
  status.textContent = "Connected";
});

socket.on("disconnect", () => {
  status.textContent = "Disconnected";
});

socket.on("intersection:state", (snapshot: IntersectionSnapshot) => {
  renderSnapshot(snapshot);
});
