import { pool } from "../../config/db";
import type { IEvent } from "./event.interface";
import AppError from "../../utils/AppError";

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

const findEventById = async (id: string | number) => {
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

    return result.rows[0];
}

const getSingleEventFromDB = async (id: string) => {
    const eventId = Number(id);

    if (!Number.isInteger(eventId) || eventId <= 0) {
        throw new AppError(400, "Invalid event id");
    }

    const result = await pool.query(
        `
        SELECT events.*, users.name AS organizer_name, users.email AS organizer_email
        FROM events
        JOIN users ON users.id = events.organizer_id
        WHERE events.id=$1
        `,
        [eventId]
    );

    if (result.rowCount === 0) {
        throw new AppError(404, "Event not found");
    }

    const { organizer_name, organizer_email, created_at, updated_at, ...event } = result.rows[0];

    return {
        ...event,
        organizer: {
            id: event.organizer_id,
            name: organizer_name,
            email: organizer_email
        },
        created_at,
        updated_at
    };
}

const getSoldTickets = async (eventId: number) => {
    const result = await pool.query(
        `
        SELECT COALESCE(SUM(tickets_booked), 0) AS sold FROM bookings
        WHERE event_id=$1 AND status='confirmed'
        `,
        [eventId]
    );

    return Number(result.rows[0].sold);
}

const updateEventIntoDB = async (id: string, payload: Partial<IEvent>, userId: number) => {
    const event = await findEventById(id);

    if (event.organizer_id !== userId) {
        throw new AppError(403, "You can only update your own events");
    }

    const fields: string[] = [];
    const values: unknown[] = [];

    Object.entries(payload).forEach(([key, value]) => {
        values.push(value);
        fields.push(`${key}=$${values.length}`);
    });

    if (payload.total_seats !== undefined) {
        const sold = await getSoldTickets(event.id);
        const availableSeats = payload.total_seats - sold;

        if (availableSeats < 0) {
            throw new AppError(400, `Total seats cannot be less than tickets already sold (${sold})`);
        }

        values.push(availableSeats);
        fields.push(`available_seats=$${values.length}`);
    }

    values.push(event.id);

    const result = await pool.query(
        `
        UPDATE events SET ${fields.join(", ")}, updated_at=NOW()
        WHERE id=$${values.length} RETURNING *
        `,
        values
    );

    return result;
}

const deleteEventFromDB = async (id: string, userId: number) => {
    const event = await findEventById(id);

    if (event.organizer_id !== userId) {
        throw new AppError(403, "You can only delete your own events");
    }

    const sold = await getSoldTickets(event.id);

    if (sold > 0) {
        throw new AppError(400, "Cannot delete an event that has confirmed bookings");
    }

    const result = await pool.query(
        `
        DELETE FROM events WHERE id=$1
        `,
        [event.id]
    );

    return result;
}

export const eventService = {
    findEventById,
    createEventIntoDB,
    getAllEventsFromDB,
    getSingleEventFromDB,
    updateEventIntoDB,
    deleteEventFromDB
}
