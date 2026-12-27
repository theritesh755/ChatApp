import { query } from "../../db/db.js";
import { logger } from "../../lib/logger.js";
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

    if (!result.rows[0]) {
      logger.error("User upsert returned no rows");
      throw new Error("User upsert returned no rows");
    }

    return hydrateUser(result.rows[0]);
  } catch (error) {
    logger.error("Database user upsert failed", { error });
    throw error;
  }
}

export async function repoUpdateUserProfile(params: {
  clerkUserId: string;
  displayName?: string;
  handle?: string;
  bio?: string;
  avatarUrl?: string;
}): Promise<User> {
  const { clerkUserId, displayName, handle, bio, avatarUrl } = params;

  const setClauses: string[] = [];
  const values: unknown[] = [clerkUserId];
  let idx = 2;

  if (displayName !== undefined) {
    setClauses.push(`display_name = $${idx++}`);
    values.push(displayName);
  }

  if (handle !== undefined) {
    setClauses.push(`handle = $${idx++}`);
    values.push(handle);
  }

  if (bio !== undefined) {
    setClauses.push(`bio = $${idx++}`);
    values.push(bio);
  }

  if (avatarUrl !== undefined) {
    setClauses.push(`avatar_url = $${idx++}`);
    values.push(avatarUrl);
  }

  setClauses.push(`updated_at = NOW()`);

  try {
    const result = await query<UserRow>(
      `
        UPDATE users
        SET ${setClauses.join(", ")}
        WHERE clerk_user_id = $1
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
      values
    );

    if (!result.rows[0]) {
      logger.warn("Profile update failed: User not found");
      throw new Error("User not found");
    }

    return hydrateUser(result.rows[0]);
  } catch (error) {
    logger.error("Database profile update failed", { error });
    throw error;
  }
}