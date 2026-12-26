import {Router} from "express";
import { getAuth } from "../config/clerk.js";
import { UnauthorizedError } from "../lib/error.js";
import { getUserFromClerk } from "../modules/users/userService.js";
import { UserProfile,UserProfileResponse, toUserProfileResponse  } from "../modules/users/userTypes.js";


export const userRouter = Router();



function toResponse(profile: UserProfile): UserProfileResponse{
    return toUserProfileResponse(profile);
}

userRouter.get("/", async(req, res, next) =>{
    try{
        const auth = getAuth(req);
        if(!auth.userId){
            throw new UnauthorizedError("Unauthorized");
        };

        const profile = await getUserFromClerk(auth.userId);
        const response = toResponse(profile);

        res.json({data: response});

    }catch(err){
        next(err);
    }
})
