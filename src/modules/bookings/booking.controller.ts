import type { NextFunction, Request, Response } from "express";
import { bookingService } from "./booking.service";
import sendResponse from "../../utils/sendResponse";

const createBooking = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const result = await bookingService.createBookingIntoDB(req.body, req.user?.id)

        sendResponse(res, {
            statusCode: 201,
            success: true,
            message: "Tickets booked successfully",
            data: result.rows[0]
        })
    } catch (error) {
        next(error)
    }
}

const getMyBookings = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const result = await bookingService.getMyBookingsFromDB(req.user?.id)

        sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Bookings retrieved successfully",
            data: result
        })
    } catch (error) {
        next(error)
    }
}

const cancelBooking = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const result = await bookingService.cancelBookingIntoDB(req.params.id as string, req.user?.id)

        sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Booking cancelled successfully",
            data: result.rows[0]
        })
    } catch (error) {
        next(error)
    }
}

export const bookingController = {
    createBooking,
    getMyBookings,
    cancelBooking
}
