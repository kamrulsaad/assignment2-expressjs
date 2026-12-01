import type { NextFunction, Request, Response } from "express";
import { authService } from "./auth.service";
import sendResponse from "../../utils/sendResponse";
import { userService } from "../users/users.service";
import AppError from "../../utils/AppError";

const registerUser = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { name, email, password, role } = req.body

        if (!name || !email || !password) {
            throw new AppError(400, "Name, email and password are required")
        }

        if (role && role !== "attendee" && role !== "organizer") {
            throw new AppError(400, "Role must be either attendee or organizer")
        }

        const existingUser = await userService.getUserByEmail(email)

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
