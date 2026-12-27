
import { clerkClient } from "@clerk/express";
import { upsertUserFromClerkProfile } from "./userRepository.js";
import { UserProfile } from "./userTypes.js";

async function fetchClerkProfile(clerkUserId: string) {
  console.log("[USER SERVICE] Fetching Clerk profile...");
  console.log("[USER SERVICE] Clerk User ID:", clerkUserId);

  try {
    const clerkUser = await clerkClient.users.getUser(clerkUserId);

    console.log("[USER SERVICE] Clerk profile fetched successfully");

    const getFullName =
      (clerkUser.firstName || " ") +
      (clerkUser.lastName ? ` ${clerkUser.lastName}` : "");

    const fullName = getFullName.trim().length > 0
      ? getFullName.trim()
      : null;

    const primaryEmail = clerkUser.emailAddresses.find(
      (email) => email.id === clerkUser.primaryEmailAddressId
    ) ?? clerkUser.emailAddresses[0];

    const email = primaryEmail?.emailAddress ?? null;
    const avatarUrl = clerkUser.imageUrl || null;

    console.log("[USER SERVICE] Profile details extracted:", {
      fullName,
      hasEmail: Boolean(email),
      hasAvatar: Boolean(avatarUrl),
    });

    return {
      fullName,
      email,
      avatarUrl,
    };

  } catch (error) {
    console.error("[USER SERVICE] Clerk profile fetch failed:", error);
    throw error;
  }
}

export async function getUserFromClerk(
  clerkUserId: string
): Promise<UserProfile> {
  console.log("[USER SERVICE] Starting getUserFromClerk");

  try {
    const { fullName, email, avatarUrl } =
      await fetchClerkProfile(clerkUserId);

    console.log("[USER SERVICE] Syncing Clerk profile with PostgreSQL...");

    const user = await upsertUserFromClerkProfile({
      clerkUserId,
      displayName: fullName,
      avatarUrl,
    });

    console.log("[USER SERVICE] User synchronization successful:", user.id);

    return {
      user,
      clerkEmail: email,
      clerkFullName: fullName,
    };

  } catch (error) {
    console.error("[USER SERVICE] getUserFromClerk failed:", error);
    throw error;
  }
}
