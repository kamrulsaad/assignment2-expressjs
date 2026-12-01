import { z } from "zod";

const createEventSchema = z.object({
    title: z.string({ error: "Title is required" }).trim().min(1, "Title is required"),
    description: z.string({ error: "Description is required" }).trim().min(1, "Description is required"),
    category: z.string({ error: "Category is required" }).trim().min(1, "Category is required"),
    date: z.string({ error: "Date is required" }).refine((value) => !isNaN(Date.parse(value)), "Date must be a valid date"),
    location: z.string({ error: "Location is required" }).trim().min(1, "Location is required"),
    total_seats: z.number({ error: "Total seats must be a number" }).int("Total seats must be a whole number").min(1, "Total seats must be greater than 0"),
    price: z.number({ error: "Price must be a number" }).min(0, "Price must be 0 or greater"),
});

const updateEventSchema = createEventSchema
    .partial()
    .refine((data) => Object.keys(data).length > 0, "At least one field is required to update");

export const eventValidation = {
    createEventSchema,
    updateEventSchema,
};
