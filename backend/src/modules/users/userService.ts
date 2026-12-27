import { clerkClient } from "@clerk/express";
import {
  upsertUserFromClerkProfile,
  repoUpdateUserProfile,
} from "./userRepository.js";
import { UserProfile } from "./userTypes.js";
import { logger } from "../../lib/logger.js";

async function fetchClerkProfile(clerkUserId: string) {
  try {
    const clerkUser = await clerkClient.users.getUser(clerkUserId);

    const getFullName =
      (clerkUser.firstName || "") +
      (clerkUser.lastName ? ` ${clerkUser.lastName}` : "");

    const fullName = getFullName.trim() || null;

    const primaryEmail =
      clerkUser.emailAddresses.find(
        (email) => email.id === clerkUser.primaryEmailAddressId
      ) ?? clerkUser.emailAddresses[0];

    const email = primaryEmail?.emailAddress ?? null;
    const avatarUrl = clerkUser.imageUrl || null;

    return {
      fullName,
      email,
      avatarUrl,
    };
  } catch (error) {
    logger.error("Failed to fetch Clerk user profile", { error });
    throw error;
  }
}

export async function getUserFromClerk(
  clerkUserId: string
): Promise<UserProfile> {
  try {
    const { fullName, email, avatarUrl } =
      await fetchClerkProfile(clerkUserId);

    const user = await upsertUserFromClerkProfile({
      clerkUserId,
      displayName: fullName,
      avatarUrl,
    });

    return {
      user,
      clerkEmail: email,
      clerkFullName: fullName,
    };
  } catch (error) {
    logger.error("Failed to synchronize Clerk user profile", { error });
    throw error;
  }
}

export async function updateUserProfile(params: {
  clerkUserId: string;
  displayName?: string;
  handle?: string;
  bio?: string;
  avatarUrl?: string;
}): Promise<UserProfile> {
  const { clerkUserId, displayName, handle, bio, avatarUrl } = params;

  try {
    const updatedUser = await repoUpdateUserProfile({
      clerkUserId,
      displayName,
      bio,
      handle,
      avatarUrl,
    });

    const { fullName, email } = await fetchClerkProfile(clerkUserId);

    return {
      user: updatedUser,
      clerkEmail: email,
      clerkFullName: fullName,
    };
  } catch (error) {
    logger.error("Failed to update user profile", { error });
    throw error;
  }
}