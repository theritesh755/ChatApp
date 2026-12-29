import { query } from "../../db/db.js";
import { BadRequestError } from "../../lib/error.js";
import { logger } from "../../lib/logger.js";

export async function listRepliesForThread(threadId: number) {
  logger.debug("Fetching replies for thread");

  if (!Number.isInteger(threadId) || threadId <= 0) {
    throw new BadRequestError("Invalid thread Id");
  }

  try {
    const result = await query(
      `
        SELECT 
          r.id,
          r.body,
          r.created_at,
          u.display_name AS author_display_name,
          u.handle AS author_handle
        FROM replies r
        JOIN users u ON u.id = r.author_user_id
        WHERE r.thread_id = $1
        ORDER BY r.created_at ASC
      `,
      [threadId]
    );

    logger.debug(
      "Replies retrieved from database"
    );

    const replies = result.rows.map((row) => ({
      id: row.id as number,
      body: row.body as string,
      createdAt: row.created_at as Date,
      author: {
        displayName: (row.author_display_name as string) ?? null,
        handle: (row.author_handle as string) ?? null,
      },
    }));

    logger.debug("Replies mapped successfully");

    return replies;
  } catch (error) {
    logger.error(
      "Failed to fetch replies from database"
    );

    throw error;
  }
}