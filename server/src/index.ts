import { createServer } from "node:http";
import { Server } from "socket.io";
import { DEFAULT_PHASES, Intersection, IntersectionController } from "../../shared/src/index.js";

const PORT = Number(process.env.PORT ?? 3001);
const TICK_MS = 100;

const intersection = new Intersection();
const controller = new IntersectionController(intersection, DEFAULT_PHASES);

const httpServer = createServer();
const io = new Server(httpServer);

io.on("connection", (socket) => {
  socket.emit(
    "intersection:state",
    controller.intersection.snapshot(controller.currentPhase.label, 0),
  );
});

setInterval(() => {
  const snapshot = controller.tick(TICK_MS);
  io.emit("intersection:state", snapshot);
}, TICK_MS);

httpServer.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
