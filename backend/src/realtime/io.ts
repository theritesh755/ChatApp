
import { Server } from "socket.io";
import { Server as HttpServer } from "http";

import { getUserFromClerk } from "../modules/users/userService.js";
import { createDirectMessage } from "../modules/chat/chatService.js";

let io: Server | null = null;

// Track online users and their connected sockets
const onlineUsers = new Map<number, Set<string>>();

function addOnlineUser(rawUserId: unknown, socketId: string) {
  const userId = Number(rawUserId);

  if (!Number.isFinite(userId) || userId <= 0) return;

  const existing = onlineUsers.get(userId);

  if (existing) {
    existing.add(socketId);
  } else {
    onlineUsers.set(userId, new Set([socketId]));
  }
}

function removeOnlineUser(rawUserId: unknown, socketId: string) {
  const userId = Number(rawUserId);

  if (!Number.isFinite(userId) || userId <= 0) return;

  const existing = onlineUsers.get(userId);

  if (!existing) return;

  existing.delete(socketId);

  if (existing.size === 0) {
    onlineUsers.delete(userId);
  }
}

function getOnlineUserIds(): number[] {
  return Array.from(onlineUsers.keys());
}

function broadcastPresence() {
  io?.emit("presence:update", {
    onlineUserIds: getOnlineUserIds(),
  });
}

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

      // Direct message event
      socket.on("dm:send", async (payload: unknown) => {
        try {
          const data = payload as {
            recipientUserId?: number;
            body?: string;
            imageUrl?: string;
          };

          const senderUserId = socket.data.userId;

          if (!senderUserId) return;

          const recipientUserId = Number(data?.recipientUserId);

          if (!Number.isFinite(recipientUserId) || recipientUserId <= 0) {
            return;
          }

          if (senderUserId === recipientUserId) return;

          console.log("dm:send", senderUserId, recipientUserId);

          const message = await createDirectMessage({
            senderUserId,
            recipientUserId,
            body: data?.body ?? "",
            imageUrl: data?.imageUrl ?? null,
          });

          const senderRoom = `dm:user:${senderUserId}`;
          const recipientRoom = `dm:user:${recipientUserId}`;

          io?.to(senderRoom).to(recipientRoom).emit("dm:message", message);

        } catch (err) {
          console.error(err);
        }
      });

      // Typing indicator event
      socket.on("dm:typing", (payload: unknown) => {
        const data = payload as {
          recipientUserId?: number;
          isTyping?: boolean;
        };

        const senderUserId = socket.data.userId;

        if (!senderUserId) return;

        const recipientUserId = Number(data?.recipientUserId);

        if (!Number.isFinite(recipientUserId) || recipientUserId <= 0) {
          return;
        }

        if (senderUserId === recipientUserId) return;

        const recipientRoom = `dm:user:${recipientUserId}`;

        io?.to(recipientRoom).emit("dm:typing", {
          senderUserId,
          isTyping: !!data?.isTyping,
        });
      });

      // Add user to online users
      addOnlineUser(localUserId, socket.id);

      // Broadcast updated online users
      broadcastPresence();

      // Handle socket disconnection
      socket.on("disconnect", () => {
        removeOnlineUser(localUserId, socket.id);

        broadcastPresence();

        console.log(`[io disconnected]------> ${socket.id}`);
      });

    } catch (err) {
      console.log(`[Error while socket connection]------> ${err}`);
      socket.disconnect(true);
    }
  });

  return io;
}
