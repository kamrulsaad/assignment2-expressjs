import { z } from "zod";

const createBookingSchema = z.object({
    event_id: z.number({ error: "Event id must be a number" }).int("Event id must be a whole number").min(1, "Event id must be a positive number"),
    tickets_booked: z.number({ error: "Tickets booked must be a number" }).int("Tickets booked must be a whole number").min(1, "Must be at least 1"),
});

export const bookingValidation = {
    createBookingSchema,
};
