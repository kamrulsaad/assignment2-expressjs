import type { NextFunction, Request, Response } from "express";
import { authService } from "./auth.service";
import sendResponse from "../../utils/sendResponse";
import { userService } from "../users/users.service";
import AppError from "../../utils/AppError";

const registerUser = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const existingUser = await userService.getUserByEmail(req.body.email)

        if (existingUser.rowCount) {
            throw new AppError(409, "Email already registered")
        }

        const result = await authService.registerUserInDB(req.body)

        sendResponse(res, {
            statusCode: 201,
            success: true,
            message: "User registered successfully",
            data: result.rows[0]
        })
    } catch (error) {
        next(error)
    }
}

export const authController = {
    registerUser
}
