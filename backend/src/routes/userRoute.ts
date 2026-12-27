
import { Router } from "express";
import { getAuth } from "../config/clerk.js";
import { UnauthorizedError } from "../lib/error.js";
import { getUserFromClerk } from "../modules/users/userService.js";
import {
  UserProfile,
  UserProfileResponse,
  toUserProfileResponse,
} from "../modules/users/userTypes.js";

export const userRouter = Router();

function toResponse(profile: UserProfile): UserProfileResponse {
  return toUserProfileResponse(profile);
}

userRouter.get("/", async (req, res, next) => {
  console.log("[USER ROUTE] GET /api/me request received");

  try {
    console.log("[USER ROUTE] Checking Clerk authentication...");

    const auth = getAuth(req);

    if (!auth.userId) {
      console.error("[USER ROUTE] Authentication failed: No userId");
      throw new UnauthorizedError("Unauthorized");
    }

    console.log("[USER ROUTE] Authentication successful");

    const profile = await getUserFromClerk(auth.userId);

    console.log("[USER ROUTE] User profile fetched successfully");

    const response = toResponse(profile);

    console.log("[USER ROUTE] Response mapped successfully");

    return res.status(200).json({
      data: response,
    });

  } catch (err) {
    console.error("[USER ROUTE] GET /api/me failed:", err);
    next(err);
  }
});
