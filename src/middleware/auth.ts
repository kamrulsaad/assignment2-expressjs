import type { NextFunction, Request, Response } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import config from "../config/env";
import AppError from "../utils/AppError";
import type { Role } from "../types";
import { userService } from "../modules/users/users.service";

const auth = (...roles: Role[]) => {
    return async (req: Request, res: Response, next: NextFunction) => {
        try {
            const authHeader = req.headers.authorization;

            if (!authHeader) {
                throw new AppError(401, "Unauthorized access");
            }

            const token = authHeader.replace("Bearer ", "");

            let decoded: JwtPayload;

            try {
                decoded = jwt.verify(token as string, config.jwt_secret) as JwtPayload;
            } catch (error) {
                throw new AppError(401, "Unauthorized access");
            }

            const user = await userService.getUserById(decoded.id);

            if (user.rowCount === 0) {
                throw new AppError(401, "Unauthorized access");
            }

            if (roles.length && !roles.includes(decoded.role)) {
                throw new AppError(403, "Forbidden access");
            }

            req.user = decoded;
            next();
        } catch (error) {
            next(error);
        }
    };
};

export default auth;
