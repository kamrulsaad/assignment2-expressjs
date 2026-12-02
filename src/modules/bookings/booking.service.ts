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

const cancelBookingIntoDB = async (id: string, userId: number) => {
    const bookingId = Number(id);

    if (!Number.isInteger(bookingId) || bookingId <= 0) {
        throw new AppError(400, "Invalid booking id");
    }

    const bookingResult = await pool.query(
        `
        SELECT bookings.*, events.date AS event_date
        FROM bookings
        JOIN events ON events.id = bookings.event_id
        WHERE bookings.id=$1
        `,
        [bookingId]
    );

    if (bookingResult.rowCount === 0) {
        throw new AppError(404, "Booking not found");
    }

    const booking = bookingResult.rows[0];

    if (booking.attendee_id !== userId) {
        throw new AppError(403, "You can only cancel your own bookings");
    }

    if (booking.status === "cancelled") {
        throw new AppError(409, "Booking is already cancelled");
    }

    if (new Date(booking.event_date) < new Date()) {
        throw new AppError(400, "Cannot cancel a booking after the event has started");
    }

    const result = await pool.query(
        `
        UPDATE bookings SET status='cancelled', updated_at=NOW()
        WHERE id=$1 AND status='confirmed' RETURNING *
        `,
        [bookingId]
    );

    if (result.rowCount === 0) {
        throw new AppError(409, "Booking is already cancelled");
    }

    await pool.query(
        `
        UPDATE events SET available_seats = available_seats + $1, updated_at=NOW()
        WHERE id=$2
        `,
        [booking.tickets_booked, booking.event_id]
    );

    return result;
}

export const bookingService = {
    createBookingIntoDB,
    getMyBookingsFromDB,
    cancelBookingIntoDB
}
