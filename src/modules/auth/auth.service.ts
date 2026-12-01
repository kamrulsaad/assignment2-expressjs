import bcrypt from "bcryptjs";
import type { IUser } from "./user.interface";
import { pool } from "../../db";

const registerUserInDB = async (payload: IUser) => {
    const { name, email, password, role } = payload;

    const hashedPassword = await bcrypt.hash(password, 11);

    const result = await pool.query(
        `
        INSERT INTO users (name, email, password, role) VALUES
        ($1, $2, $3, COALESCE($4)) RETURNING *
        `,
        [name, email, hashedPassword, role]
    );

    
    return result;
}

export const authService = {
    registerUserInDB
}