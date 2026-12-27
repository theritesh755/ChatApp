
import { query } from "../../db/db.js";
import { User, UserRow } from "./userTypes.js";

function hydrateUser(row: UserRow): User {
  return {
    id: row.id,
    clerkUserId: row.clerk_user_id,
    displayName: row.display_name,
    handle: row.handle,
    bio: row.bio,
    avatarUrl: row.avatar_url,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function upsertUserFromClerkProfile(params: {
  clerkUserId: string;
  displayName: string | null;
  avatarUrl: string | null;
}): Promise<User> {
  const { clerkUserId, displayName, avatarUrl } = params;

  console.log("[USER REPOSITORY] Starting upsert");
  console.log("[USER REPOSITORY] Clerk ID:", clerkUserId);
  console.log("[USER REPOSITORY] Display name:", displayName);

  try {
    const result = await query<UserRow>(
      `
        INSERT INTO users (clerk_user_id, display_name, avatar_url)
        VALUES ($1, $2, $3)
        ON CONFLICT (clerk_user_id)
        DO UPDATE SET
          updated_at = NOW()
        RETURNING
          id,
          clerk_user_id,
          display_name,
          handle,
          avatar_url,
          bio,
          created_at,
          updated_at
      `,
      [clerkUserId, displayName, avatarUrl]
    );

    console.log("[USER REPOSITORY] Rows returned:", result.rows.length);

    if (!result.rows[0]) {
      throw new Error("User upsert returned no rows");
    }

    const user = hydrateUser(result.rows[0]);

    console.log("[USER REPOSITORY] User upsert successful:", user.id);

    return user;
  } catch (error) {
    console.error("[USER REPOSITORY] Database upsert failed:", error);
    throw error;
  }
}
