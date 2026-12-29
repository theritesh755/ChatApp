import { Router } from "express";
import { z } from "zod";
import { getAuth } from "@clerk/express";

import { logger } from "../lib/logger.js";
import { UnauthorizedError, BadRequestError } from "../lib/error.js";

import {
  listCategories,
  createdThread,
  getThreadById,
  listThreads,
  parseThreadListFilter,
} from "../modules/threads/threadRepository.js";

import { listRepliesForThread } from "../modules/threads/repliesRepository.js";
import { getUserFromClerk } from "../modules/users/userService.js";

export const threadRouter = Router();

// Validation Schema
const CreatedThreadSchema = z.object({
  title: z.string().trim().min(5).max(200),
  body: z.string().trim().min(10).max(2000),
  categorySlug: z.string().trim().min(1),
});

// GET: List Categories
threadRouter.get("/categories", async (_req, res, next) => {
  try {
    logger.debug("Fetching all categories");

    const categories = await listCategories();

    logger.debug("Categories fetched successfully", {
      count: categories.length,
    });

    res.json({ data: categories });
  } catch (error) {
    logger.error("GET /categories failed", error);
    next(error);
  }
});

// POST: Create Thread
threadRouter.post("/threads", async (req, res, next) => {
  try {
    logger.debug("Thread creation request received");

    const auth = getAuth(req);


    if (!auth.userId) {
      throw new UnauthorizedError("Unauthorized");
    }

    const parsedBody = CreatedThreadSchema.safeParse(req.body);

    if (!parsedBody.success) {
      logger.debug("Thread creation validation failed", {
        errors: parsedBody.error.flatten(),
      });
   
      throw new BadRequestError("Invalid thread details");
    }

    const { title, body, categorySlug } = parsedBody.data;

    const profile = await getUserFromClerk(auth.userId);

    const newlyCreatedThread = await createdThread({
      categorySlug,
      authorUserId: profile.user.id,
      title,
      body,
    });

    logger.info("Thread created successfully", {
      threadId: newlyCreatedThread.id,
      authorUserId: profile.user.id,
    });

    res.status(201).json({
      data: newlyCreatedThread,
    });
  } catch (error) {
    logger.error("POST /threads failed", error);
    next(error);
  }
});

// GET: Thread Details
threadRouter.get("/threads/:threadId", async (req, res, next) => {
  try {
    const threadId = Number(req.params.threadId);

    if (!Number.isInteger(threadId) || threadId <= 0) {
      throw new BadRequestError("Invalid Thread Id");
    }

    const auth = getAuth(req);

    if (!auth.userId) {
      throw new UnauthorizedError("Unauthorized");
    }



    const profile = await getUserFromClerk(auth.userId);

    console.log(" Profile fetched");

    const thread = await getThreadById(threadId);

    console.log(" Thread fetched");

    res.json({
      data: {
        ...thread,
        viewerUserId: profile.user.id,
      },
    });
  } catch (err) {
    console.error("GET THREAD ERROR:", err);
    next(err);
  }
});


// GET: List Threads
threadRouter.get("/threads", async (req, res, next) => {
  try {
    const filter = parseThreadListFilter({
      page: req.query.page,
      pageSize: req.query.pageSize,
      category: req.query.category,
      q: req.query.q,
      sort: req.query.sort,
    });

    const threads = await listThreads(filter);

    res.json({
      data: threads,
    });
  } catch (err) {
    next(err);
  }
});

// Replies & Likes Endpoints
// GET: List Replies for a Thread
threadRouter.get("/threads/:threadId/replies", async (req, res, next) => {
  const threadId = Number(req.params.threadId);

  try {
    logger.debug(`Fetching Replies of ThreadId:${threadId}`)

    if (!Number.isInteger(threadId) || threadId <= 0) {
      throw new BadRequestError("Invalid Thread Id");
    }

    const auth = getAuth(req);

    logger.debug(
  `Checking authentication (threadId: ${threadId}, userId: ${auth.userId})`
);

    if (!auth.userId) {
      throw new UnauthorizedError("Unauthorized");
    }

    const replies = await listRepliesForThread(threadId);

    logger.debug(
      `Replies getched suceesfully( threadId:${threadId}, replyCount:${replies.length})`
    );

    res.json({ data: replies });
  } catch (error) {
     logger.error(
    `Failed to fetch thread replies (threadId: ${threadId}): ${
      error instanceof Error ? error.stack : String(error)
    }`
  );

    next(error);
  }
});