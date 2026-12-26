import {Router} from "express";
import { userRouter } from "./userRoute.js";

export const apiRouter = Router();


apiRouter.use("/me", userRouter)