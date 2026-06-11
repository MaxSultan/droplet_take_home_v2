import { Application } from "pixi.js";
import { io } from "socket.io-client";
import type { IntersectionSnapshot } from "@traffic/shared";
import { CANVAS_SIZE, GRASS_COLOR } from "./constants.js";
import { IntersectionView } from "./views/intersection-view.js";

const app = new Application();
await app.init({
  width: CANVAS_SIZE,
  height: CANVAS_SIZE,
  backgroundColor: GRASS_COLOR,
  antialias: true,
});

const mount = document.getElementById("app");
const status = document.getElementById("status");
if (!mount || !status) {
  throw new Error("Missing mount elements");
}

mount.appendChild(app.canvas);

const intersectionView = new IntersectionView();
app.stage.addChild(intersectionView.container);

const socket = io();

socket.on("connect", () => {
  status.textContent = "Connected";
});

socket.on("disconnect", () => {
  status.textContent = "Disconnected";
});

socket.on("intersection:state", (snapshot: IntersectionSnapshot) => {
  intersectionView.render(snapshot);
});
