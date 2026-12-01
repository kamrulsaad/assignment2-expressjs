import { Router } from "express";
import { bookingController } from "./booking.controller";
import auth from "../../middleware/auth";
import validateRequest from "../../middleware/validateRequest";
import { bookingValidation } from "./booking.validation";
import { USER_ROLE } from "../../types";

const router = Router();

router.post("/",
    auth(USER_ROLE.attendee, USER_ROLE.organizer),
    validateRequest(bookingValidation.createBookingSchema),
    bookingController.createBooking
)

router.get("/",
    auth(),
    bookingController.getMyBookings
)

router.patch("/:id/cancel",
    auth(),
    bookingController.cancelBooking
)

export const bookingRoute = router;
