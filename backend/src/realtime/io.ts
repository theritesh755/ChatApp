
import { Server } from "socket.io";
import { Server as HttpServer } from "http";

import { getUserFromClerk } from "../modules/users/userService.js";
import { createDirectMessage } from "../modules/chat/chatService.js";

let io: Server | null = null;

// Track online users and their connected sockets
const onlineUsers = new Map<number, Set<string>>();

function addOnlineUser(userId: number, socketId: string): void {
  const existing = onlineUsers.get(userId);

  if (existing) {
    existing.add(socketId);
  } else {
    onlineUsers.set(userId, new Set([socketId]));
  }
}

function removeOnlineUser(userId: number, socketId: string): void {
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

function broadcastPresence(): void {
  io?.emit("presence:update", {
    onlineUserIds: getOnlineUserIds(),
  });
}

export function initIo(httpServer: HttpServer): Server {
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

      if (!Number.isFinite(localUserId) || localUserId <= 0) {
        console.log(`[Invalid user id]------> ${socket.id}`);
        socket.disconnect(true);
        return;
      }

      if (!socket.connected) return;

      socket.data.userId = localUserId;
      socket.data.displayName = profile.user.displayName ?? null;
      socket.data.handle = profile.user.handle ?? null;

      // Join notification and DM rooms
      const notiRoom = `notifications:user:${localUserId}`;
      const dmRoom = `dm:user:${localUserId}`;

      await socket.join(notiRoom);
      await socket.join(dmRoom);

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
          const recipientUserId = Number(data?.recipientUserId);

          if (!senderUserId) return;

          if (!Number.isFinite(recipientUserId) || recipientUserId <= 0) {
            return;
          }

          if (senderUserId === recipientUserId) return;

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
          console.error("[dm:send error]", err);
        }
      });

      // Typing indicator event
      socket.on("dm:typing", (payload: unknown) => {
        const data = payload as {
          recipientUserId?: number;
          isTyping?: boolean;
        };

        const senderUserId = socket.data.userId;
        const recipientUserId = Number(data?.recipientUserId);

        if (!senderUserId) return;

        if (!Number.isFinite(recipientUserId) || recipientUserId <= 0) {
          return;
        }

        if (senderUserId === recipientUserId) return;

        io?.to(`dm:user:${recipientUserId}`).emit("dm:typing", {
          senderUserId,
          isTyping: Boolean(data?.isTyping),
        });
      });

      // Add user to online users
      addOnlineUser(localUserId, socket.id);

      // Broadcast presence update
      broadcastPresence();

      // Handle disconnection
      socket.on("disconnect", () => {
        removeOnlineUser(localUserId, socket.id);

        broadcastPresence();

        console.log(`[io disconnected]------> ${socket.id}`);
      });
    } catch (err) {
      console.error("[Socket connection error]", err);
      socket.disconnect(true);
    }
  });

  return io;
}

// Export Socket.IO instance
export function getIo(): Server | null {
  return io;
}
