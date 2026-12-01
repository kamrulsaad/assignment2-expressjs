import { pool } from "../../config/db";
import type { IEvent } from "./event.interface";
import AppError from "../../utils/AppError";
import { userService } from "../users/users.service";

const createEventIntoDB = async (payload: IEvent, organizerId: number) => {
    const { title, description, category, date, location, total_seats, price } = payload;

    const result = await pool.query(
        `
        INSERT INTO events 
        (title, description, category, date, location, total_seats, available_seats, price, organizer_id) VALUES
        ($1, $2, $3, $4, $5, $6, $6, $7, $8) RETURNING *
        `,
        [title, description, category, date, location, total_seats, price, organizerId]
    );

    return result;
}

const getAllEventsFromDB = async (search?: string) => {
    if (search) {
        const result = await pool.query(
            `
            SELECT * FROM events
            WHERE title ILIKE $1 OR description ILIKE $1
            ORDER BY created_at DESC
            `,
            [`%${search}%`]
        );

        return result;
    }

    const result = await pool.query(
        `
        SELECT * FROM events ORDER BY created_at DESC
        `
    );

    return result;
}

const getSingleEventFromDB = async (id: string) => {
    const eventId = Number(id);

    if (!Number.isInteger(eventId) || eventId <= 0) {
        throw new AppError(400, "Invalid event id");
    }

    const result = await pool.query(
        `
        SELECT * FROM events WHERE id=$1
        `,
        [eventId]
    );

    if (result.rowCount === 0) {
        throw new AppError(404, "Event not found");
    }

    const { created_at, updated_at, ...event } = result.rows[0];

    const organizer = await userService.getUserById(event.organizer_id);

    return {
        ...event,
        organizer: {
            id: organizer.rows[0].id,
            name: organizer.rows[0].name,
            email: organizer.rows[0].email
        },
        created_at,
        updated_at
    };
}

export const eventService = {
    createEventIntoDB,
    getAllEventsFromDB,
    getSingleEventFromDB
}
