import type { NextFunction, Request, Response } from "express";
import { eventService } from "./event.service";
import sendResponse from "../../utils/sendResponse";

const createEvent = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const result = await eventService.createEventIntoDB(req.body, req.user?.id)

        sendResponse(res, {
            statusCode: 201,
            success: true,
            message: "Event created successfully",
            data: result.rows[0]
        })
    } catch (error) {
        next(error)
    }
}

const getAllEvents = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const result = await eventService.getAllEventsFromDB(req.query.search as string)

        sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Events retrieved successfully",
            data: result.rows
        })
    } catch (error) {
        next(error)
    }
}

const getSingleEvent = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const result = await eventService.getSingleEventFromDB(req.params.id as string)

        sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Event retrieved successfully",
            data: result
        })
    } catch (error) {
        next(error)
    }
}

const updateEvent = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const result = await eventService.updateEventIntoDB(req.params.id as string, req.body, req.user?.id)

        sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Event updated successfully",
            data: result.rows[0]
        })
    } catch (error) {
        next(error)
    }
}

const deleteEvent = async (req: Request, res: Response, next: NextFunction) => {
    try {
        await eventService.deleteEventFromDB(req.params.id as string, req.user?.id)

        sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Event deleted successfully",
            data: null
        })
    } catch (error) {
        next(error)
    }
}

export const eventController = {
    createEvent,
    getAllEvents,
    getSingleEvent,
    updateEvent,
    deleteEvent
}
