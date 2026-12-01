import { z } from "zod";

const signupSchema = z.object({
    name: z.string({ error: "Name is required" }).trim().min(1, "Name is required"),
    email: z.email({ error: "A valid email is required" }),
    password: z.string({ error: "Password is required" }).min(1, "Password is required"),
    role: z.enum(["attendee", "organizer"], { error: "Role must be either attendee or organizer" }).optional(),
});

const loginSchema = z.object({
    email: z.email({ error: "A valid email is required" }),
    password: z.string({ error: "Password is required" }).min(1, "Password is required"),
});

export const authValidation = {
    signupSchema,
    loginSchema,
};
