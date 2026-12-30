
import { Server } from "socket.io";
import { Server as HttpServer } from "http";

let io: Server | null = null;

export function initIo(httpServer: HttpServer) {
  if (io) return io;

  io = new Server(httpServer, {
    cors: {
      origin: "http://localhost:4000",
      credentials: true,
    },
  });

  return io;
}
