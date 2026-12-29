import {logger} from "../lib/logger.js";
import  {getAuth} from "@clerk/express";
import { Request, Response, NextFunction } from "express";
import {UnauthorizedError} from "../lib/error.js";

export function requireAuthAPi(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  const auth = getAuth(req);
  logger.debug(`Path: ${req.originalUrl}`);
logger.debug(`Authorization: ${req.headers.authorization ? "Present" : "Missing"}`);
logger.debug(`User ID: ${auth.userId ?? "Missing"}`);
logger.debug(`Session ID: ${auth.sessionId ?? "Missing"}`);
  logger.debug(`Authorization Header: ${req.headers.authorization ? "Present" : "Missing"}`);
  logger.debug(`Clerk User ID: ${auth.userId ?? "Missing"}`);
  logger.debug(`Clerk Session ID: ${auth.sessionId ?? "Missing"}`);

  if (!auth.userId) {
    logger.error("Clerk authentication failed");
    return next(
      new UnauthorizedError("You must be signed in to access this resource!")
    );
  }

  logger.debug(`Authenticated user: ${auth.userId}`);

  return next();
}