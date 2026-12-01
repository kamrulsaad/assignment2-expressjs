import { pool } from "../../config/db";
import AppError from "../../utils/AppError";
import { eventService } from "../events/event.service";
import type { IBooking } from "./booking.interface";

const createBookingIntoDB = async (payload: IBooking, userId: number) => {
    const { event_id, tickets_booked } = payload;

    const event = await eventService.findEventById(event_id);

    if (event.organizer_id === userId) {
        throw new AppError(403, "Organizers cannot book their own events");
    }

    if (new Date(event.date) < new Date()) {
        throw new AppError(400, "Cannot book an event that has already passed");
    }

    if (event.available_seats < tickets_booked) {
        throw new AppError(400, "Insufficient available seats for this event");
    }

    const totalPrice = Number(event.price) * tickets_booked;

    const updatedEvent = await pool.query(
        `
        UPDATE events SET available_seats = available_seats - $1, updated_at=NOW()
        WHERE id=$2 AND available_seats >= $1
        `,
        [tickets_booked, event.id]
    );

    if (updatedEvent.rowCount === 0) {
        throw new AppError(400, "Insufficient available seats for this event");
    }

    const result = await pool.query(
        `
        INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price) VALUES
        ($1, $2, $3, $4) RETURNING *
        `,
        [event.id, userId, tickets_booked, totalPrice]
    );

    return result;
}

const getMyBookingsFromDB = async (userId: number) => {
    const result = await pool.query(
        `
        SELECT bookings.*, events.title, events.date, events.location
        FROM bookings
        JOIN events ON events.id = bookings.event_id
        WHERE bookings.attendee_id=$1
        ORDER BY bookings.created_at DESC
        `,
        [userId]
    );

    return result.rows.map((booking) => ({
        id: booking.id,
        event: {
            id: booking.event_id,
            title: booking.title,
            date: booking.date,
            location: booking.location
        },
        tickets_booked: booking.tickets_booked,
        total_price: booking.total_price,
        status: booking.status,
        created_at: booking.created_at
    }));
}

export const bookingService = {
    createBookingIntoDB,
    getMyBookingsFromDB
}
