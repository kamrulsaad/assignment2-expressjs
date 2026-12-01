import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import type { IUser } from "../users/user.interface";
import { pool } from "../../config/db";
import config from "../../config/env";
import AppError from "../../utils/AppError";
import { userService } from "../users/users.service";

const registerUserInDB = async (payload: IUser) => {
    const { name, email, password, role } = payload;

    const existingUser = await userService.getUserByEmail(email);

    if (existingUser.rowCount) {
        throw new AppError(409, "Email already registered");
    }

    const hashedPassword = await bcrypt.hash(password, 11);

    const result = await pool.query(
        `
        INSERT INTO users (name, email, password, role) VALUES
        ($1, $2, $3, COALESCE($4, 'attendee')) RETURNING *
        `,
        [name, email, hashedPassword, role]
    );

    delete result.rows[0].password;
    return result;
}

const loginUserFromDB = async (payload: { email: string; password: string }) => {
    const { email, password } = payload;

    const result = await userService.getUserByEmail(email);

    if (result.rowCount === 0) {
        throw new AppError(401, "Invalid email or password");
    }

    const user = result.rows[0];

    const isPasswordMatched = await bcrypt.compare(password, user.password);

    if (!isPasswordMatched) {
        throw new AppError(401, "Invalid email or password");
    }

    const token = jwt.sign(
        { id: user.id, role: user.role },
        config.jwt_secret,
        { expiresIn: config.jwt_expires_in }
    );

    return {
        token,
        user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role
        }
    };
}

export const authService = {
    registerUserInDB,
    loginUserFromDB
}
