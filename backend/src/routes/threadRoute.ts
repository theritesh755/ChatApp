import { Router } from "express";
import { z } from "zod";
import { getAuth } from "@clerk/express";

import { logger } from "../lib/logger.js";
import { UnauthorizedError, BadRequestError } from "../lib/error.js";
import { requireAuthAPi } from "../middleware/requireAuthApi.js";

import {
  listCategories,
  createdThread,
  getThreadById,
  listThreads,
  parseThreadListFilter,
} from "../modules/threads/threadRepository.js";

import { listRepliesForThread, 
  createReply,
  findReplyAuthor,
  deleteReplyById,
  likeThreadOnce,
  removeThreadOnce
} from "../modules/threads/repliesRepository.js";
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
threadRouter.post("/threads",requireAuthAPi, async (req, res, next) => {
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

// POST: Create Reply
threadRouter.post("/threads/:threadId/replies", requireAuthAPi, async (req, res, next) => {
  try {
    logger.debug("Creating reply request received");

    const auth = getAuth(req);

    logger.debug(`Checking authentication: ${auth.userId ? "Authenticated" : "Unauthenticated"}`);

    if (!auth.userId) {
      throw new UnauthorizedError("Unauthorized");
    }
    logger.debug(`Auth userId: ${auth.userId}`);
    logger.debug(`Auth sessionId: ${auth.sessionId}`);

    const threadId = Number(req.params.threadId);

    logger.debug(`Validating threadId: ${threadId}`);

    if (!Number.isInteger(threadId) || threadId <= 0) {
      throw new BadRequestError("Invalid thread Id");
    }

    const bodyRaw =
      typeof req.body?.body === "string" ? req.body.body : "";

    logger.debug(`Validating reply body length: ${bodyRaw.trim().length}`);

    if (bodyRaw.trim().length <= 2) {
      throw new BadRequestError("Reply is too short!");
    }

    logger.debug(`Fetching user profile for Clerk ID: ${auth.userId}`);

    const profile = await getUserFromClerk(auth.userId);

    logger.debug(`Creating reply for userId: ${profile.user.id}, threadId: ${threadId}`);

    const reply = await createReply({
      threadId,
      authorUserId: profile.user.id,
      body: bodyRaw.trim(),
    });

    logger.info(`Reply created successfully. Reply ID: ${reply.id}`);

    res.status(201).json({ data: reply });
  } catch (error) {
    logger.error("Failed to create reply", error);
    next(error);
  }
});


threadRouter.delete("/replies/:replyId", async (req, res, next) => {
  try {
    const auth = getAuth(req);
    if (!auth.userId) {
      throw new UnauthorizedError("Unauthorized");
    }

    const replyId = Number(req.params.replyId);
    if (!Number.isInteger(replyId) || replyId <= 0) {
      throw new BadRequestError("Invalid replyId");
    }

    const profile = await getUserFromClerk(auth.userId);
    const authorUserId = await findReplyAuthor(replyId);

    if (authorUserId !== profile.user.id) {
      throw new UnauthorizedError("You can only delete your own replies");
    }

    await deleteReplyById(replyId);

    res.status(204).send();
  } catch (e) {
    next(e);
  }
});

threadRouter.post("/threads/:threadId/like", async (req, res, next) => {
  try {
    const auth = getAuth(req);

    if (!auth.userId) {
      throw new UnauthorizedError("Unauthorized");
    }

    const threadId = Number(req.params.threadId);

    if (!Number.isInteger(threadId) || threadId <= 0) {
      throw new BadRequestError("Invalid Thread ID");
    }

    const profile = await getUserFromClerk(auth.userId);

    logger.debug(`PostgreSQL User ID: ${profile.user.id}`);
    logger.debug(`User ID Type: ${typeof profile.user.id}`);

    await likeThreadOnce({
      threadId,
      userId: profile.user.id,
    });

    res.status(204).send();
  } catch (error) {
    next(error);
  }
});


threadRouter.delete("/threads/:threadId/like", async(req, res, next)=>{
  try{
    const auth = getAuth(req);

    if(!auth.userId){
      throw new UnauthorizedError('Unathorized');
    }
    const threadId = Number(req.params.threadId);
    if(!Number.isInteger(threadId) || threadId <= 0){
      throw new BadRequestError("Invalid thread Id");
    }
    const profile = await getUserFromClerk(auth.userId);

    await removeThreadOnce({
      threadId,
      userId: profile.user.id,
    });

    res.status(204).send();
  }catch(error){
    next(error);
  }
})