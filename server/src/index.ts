import { createServer } from "node:http";
import { Server } from "socket.io";
import {
  CarFlowController,
  CarSpawner,
  DEFAULT_PHASES,
  Intersection,
  IntersectionController,
} from "../../shared/src/index.js";

const PORT = Number(process.env.PORT ?? 3001);
const TICK_MS = 100;

const intersection = new Intersection();
const controller = new IntersectionController(intersection, DEFAULT_PHASES);
const spawner = new CarSpawner();
const carFlow = new CarFlowController();

const httpServer = createServer();
const io = new Server(httpServer);

io.on("connection", (socket) => {
  socket.emit(
    "intersection:state",
    controller.intersection.snapshot(controller.currentPhase.label, controller.phaseElapsedMs),
  );
});

setInterval(() => {
  for (const event of spawner.tick(TICK_MS, intersection)) {
    io.emit("car:enqueued", event);
  }

  const snapshot = controller.tick(TICK_MS);

  for (const event of carFlow.tick(TICK_MS, intersection, controller.phaseRemainingMs)) {
    io.emit("car:crossing", event);
  }

  io.emit("intersection:state", snapshot);
}, TICK_MS);

httpServer.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
