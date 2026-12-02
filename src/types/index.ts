export type TResponse<T> = {
    statusCode: number;
    success: boolean;
    message: string;
    data?: T;
};

export type Role = "attendee" | "organizer";

export const USER_ROLE = {
    attendee: "attendee",
    organizer: "organizer"
} as const;
