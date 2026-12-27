import { Router } from "express";
import { z } from "zod";

import { getAuth } from "../config/clerk.js";
import { logger } from "../lib/logger.js";
import { UnauthorizedError } from "../lib/error.js";
import {
  getUserFromClerk,
  updateUserProfile,
} from "../modules/users/userService.js";

import { toUserProfileResponse,UserProfile, UserProfileResponse,} from "../modules/users/userTypes.js";

export const userRouter = Router();

const userProfileUpdateSchema = z
  .object({
    displayName: z.string().trim().min(1).max(50).optional(),

    handle: z.union([
      z.literal(""),
      z.string().trim().min(1).max(30),
    ]).optional(),

    bio: z.string().trim().max(500).optional(),

    avatarUrl: z.union([
      z.literal(""),
      z.string().trim().url("Avatar must be a valid URL"),
    ]).optional(),
  })
  .refine(
    (data) => Object.values(data).some((value) => value !== undefined),
    { message: "At least one field is required" }
  );

function toResponse(profile: UserProfile): UserProfileResponse {
  return toUserProfileResponse(profile);
}

// GET /api/me
userRouter.get("/", async (req, res, next) => {
  try {
    const auth = getAuth(req);

    if (!auth.userId) {
      logger.warn("GET /me: Unauthorized request");
      throw new UnauthorizedError("Unauthorized");
    }

    const profile = await getUserFromClerk(auth.userId);
    const response = toResponse(profile);

    return res.status(200).json({
      data: response,
    });
  } catch (error) {
    logger.error("GET /me failed", { error });
    next(error);
  }
});

// PATCH /api/me
userRouter.patch("/", async (req, res, next) => {
  try {
    const auth = getAuth(req);

    if (!auth.userId) {
      logger.warn("PATCH /me: Unauthorized request");
      throw new UnauthorizedError("Unauthorized");
    }

    const parsedBody = userProfileUpdateSchema.parse(req.body);

    const { displayName, handle, bio, avatarUrl } = parsedBody;

    logger.info("PATCH /me: Profile update started");

    const profile = await updateUserProfile({
      clerkUserId: auth.userId,
      displayName,
      handle,
      bio,
      avatarUrl,
    });

    const response = toResponse(profile);

    logger.info("PATCH /me: Profile updated successfully");

    return res.status(200).json({
      data: response,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
    logger.error("PATCH validation failed", {
      issues: error.issues,
    });
  } else {
    logger.error("PATCH /me failed", { error });
  }

  next(error);
  }
});