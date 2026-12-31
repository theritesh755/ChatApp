import { getAuth } from "@clerk/express";
import { Router } from "express";
import { getUserFromClerk } from "../modules/users/userService.js";
import {
  listChatUsers,
  listDirectMessages,
} from "../modules/chat/chatService.js";
import { logger } from "../lib/logger.js";

export const chatRouter = Router();

// GET: List Chat Users
chatRouter.get("/users", async (req, res, next) => {
  try {
    logger.debug("GET /chat/users - Request received");

    const auth = getAuth(req);

    if (!auth.userId) {
      logger.warn("GET /chat/users - Unauthorized request");
      return res.status(401).json({ error: "Not authenticated" });
    }

    logger.debug(`Fetching user profile from Clerk. ClerkId: ${auth.userId}`);

    const profile = await getUserFromClerk(auth.userId);
    const currentUserId = profile.user.id as number;

    logger.debug(`Authenticated UserId: ${currentUserId}`);

    const users = await listChatUsers(currentUserId);

    logger.info(
      `GET /chat/users - Successfully fetched ${users.length} users`
    );

    return res.json({ data: users });
  } catch (err) {
    logger.error("GET /chat/users - Failed to fetch chat users");
    next(err);
  }
});


// GET: List Conversation Messages
chatRouter.get(
  "/conversations/:otherUserId/messages",
  async (req, res, next) => {
    try {
      logger.debug(
        "GET /chat/conversations/:otherUserId/messages - Request received"
      );

      const auth = getAuth(req);

      if (!auth.userId) {
        logger.warn("Conversation messages - Unauthorized request");
        return res.status(401).json({ error: "Not authenticated" });
      }

      logger.debug(`Fetching Clerk profile. ClerkId: ${auth.userId}`);

      const profile = await getUserFromClerk(auth.userId);
      const currentUserId = profile.user.id as number;

      logger.debug(`Authenticated UserId: ${currentUserId}`);

      // Validate Other User ID
      const rawOtherUserId = req.params.otherUserId;
      const otherUserId = Number(rawOtherUserId);

      if (
        !Number.isInteger(otherUserId) ||
        otherUserId <= 0
      ) {
        logger.warn(
          `Invalid otherUserId received: ${rawOtherUserId}`
        );

        return res.status(400).json({
          error: "Invalid recipient user ID",
        });
      }

      if (otherUserId === currentUserId) {
        logger.warn(
          `User ${currentUserId} attempted to fetch their own conversation`
        );

        return res.status(400).json({
          error: "Cannot fetch a conversation with yourself",
        });
      }

      // Validate Limit
      const limitParam = req.query.limit;

      let limit = 100;

      if (typeof limitParam === "string") {
        limit = Number.parseInt(limitParam, 10);

        if (!Number.isInteger(limit) || limit <= 0) {
          logger.warn(`Invalid conversation limit: ${limitParam}`);

          return res.status(400).json({
            error: "Invalid message limit",
          });
        }
      }

      logger.debug(
        `Fetching conversation: UserId ${currentUserId} <-> UserId ${otherUserId}, Limit: ${limit}`
      );

      const messages = await listDirectMessages({
        userId: currentUserId,
        otherUserId,
        limit,
      });

      logger.info(
        `Conversation fetched successfully. MessageCount: ${messages.length}`
      );

      return res.json({ data: messages });
    } catch (err) {
      logger.error(
        "GET /chat/conversations/:otherUserId/messages - Request failed"
      );
      next(err);
    }
  }
);