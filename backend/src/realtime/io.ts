
import { Server } from "socket.io";
import { Server as HttpServer } from "http";
import { getUserFromClerk } from "../modules/users/user.service.js";

let io: Server | null = null;

export function initIo(httpServer: HttpServer) {
  if (io) return io;

  io = new Server(httpServer, {
    cors: {
      origin: "http://localhost:4000",
      credentials: true,
    },
  });

  io.on("connection", async (socket) => {
    console.log(`[io connection]------> ${socket.id}`);

    try {
      const clerkUserId = socket.handshake.auth?.userId;

      if (!clerkUserId || typeof clerkUserId !== "string") {
        console.log(`[Missing clerk user id]------> ${socket.id}`);
        socket.disconnect(true);
        return;
      }

      const profile = await getUserFromClerk(clerkUserId);

      const localUserId = Number(profile.user.id);
      const displayName = profile.user.displayName ?? null;
      const handle = profile.user.handle ?? null;

      if (!Number.isFinite(localUserId) || localUserId <= 0) {
        console.log(`[Invalid user id]------> ${socket.id}`);
        socket.disconnect(true);
        return;
      }

      // Store authenticated user information
      socket.data.userId = localUserId;
      socket.data.displayName = displayName;
      socket.data.handle = handle;

      // Join notification room
      const notiRoom = `notifications:user:${localUserId}`;
      socket.join(notiRoom);

      // Join direct message room
      const dmRoom = `dm:user:${localUserId}`;
      socket.join(dmRoom);

      console.log(`[Socket authenticated] User: ${localUserId}`);
      console.log(`[Socket joined] ${notiRoom}`);
      console.log(`[Socket joined] ${dmRoom}`);

    } catch (err) {
      console.log(`[Error while socket connection]------> ${err}`);
      socket.disconnect(true);
    }
  });

  return io;
}
