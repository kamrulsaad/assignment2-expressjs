import express, { type Application, type Request, type Response } from "express";
import sendResponse from "./utils/sendResponse";
import { authRoute } from "./modules/auth/auth.route";
import { eventRoute } from "./modules/events/event.route";
import { bookingRoute } from "./modules/bookings/booking.route";
import globalErrorHandler from "./middleware/globalErrorHandler";
import logger from "./middleware/logger";
import cors from 'cors'

const app: Application = express();

const corsOptions = {
    origin: ["http://localhost:3000"],
    optionsSuccessStatus: 200
}

app.use(cors(corsOptions))
app.use(express.json());
app.use(logger)

app.use("/api/v1/auth", authRoute)
app.use("/api/v1/events", eventRoute)
app.use("/api/v1/bookings", bookingRoute)

app.get("/", (req: Request, res: Response) => {
    sendResponse(res, {
        statusCode: 200,
        success: true,
        message: "This is Root Route"
    });
});

app.use(globalErrorHandler);

export default app;