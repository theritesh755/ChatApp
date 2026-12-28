
import { Router } from "express";
import { userRouter } from "./userRoute.js";
import { logger } from "../lib/logger.js";
import { threadRouter } from "./threadRoute.js";
export const apiRouter = Router();

logger.info("Registering API routes");

apiRouter.use("/me", (req, _res, next) => {
  logger.info(`Incoming request: ${req.method} /api/me`);
  next();
}, userRouter);

apiRouter.use("/threads", threadRouter);

logger.info("API routes registered successfully");
