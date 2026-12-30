import { Router } from "express";
import {getAuth } from "../config/clerk.js";
import { UnauthorizedError } from "../lib/error.js";
import { getUserFromClerk } from "../modules/users/userService.js";
import { logger } from "../lib/logger.js";
import {listNotificationsForUser} from "../modules/notifications/notificationService.js";

export const notificationRouter = Router();


// get unreadonly= true|false
// /api/notifications?unreadonly=true|false

notificationRouter.get("/", async(req,res,next)=>{
    try{
        const auth = getAuth(req);
        if(!auth.userId){
            throw new UnauthorizedError("Please Sign In");
        }

        const profile = await getUserFromClerk(auth.userId);
        const isUnreadOnly = req.query.unreadOnly == "true";

        const notifications = await listNotificationsForUser({
            userId: profile.user.id,
            unreadOnly: isUnreadOnly,
        });

        res.json({data:notifications});

    }catch(error){
        logger.error("/ GET notification Failed", error);
        next(error);
    }
})