import { createServer } from "http";
import next from "next";
import { Server as SocketIOServer } from "socket.io";
import { GameManager } from "./lib/server/game-manager";
import {
  ServerToClientEvents,
  ClientToServerEvents,
  InterServerEvents,
  SocketData
} from "./lib/types";

const dev = process.env.NODE_ENV !== "production";
const host = "0.0.0.0";
const port = Number(process.env.PORT ?? 3000);

const app = next({ dev, hostname: host, port });
const handle = app.getRequestHandler();
const gameManager = new GameManager();

void app.prepare().then(() => {
  const httpServer = createServer((req, res) => handle(req, res));

  const io = new SocketIOServer<
    ClientToServerEvents,
    ServerToClientEvents,
    InterServerEvents,
    SocketData
  >(httpServer, {
    cors: {
      origin: "*"
    }
  });

  gameManager.attach(io);

  io.on("connection", (socket) => {
    gameManager.registerSocket(socket);
  });

  httpServer.listen(port, host, () => {
    console.log(`> Ready on http://localhost:${port}`);
  });
});
