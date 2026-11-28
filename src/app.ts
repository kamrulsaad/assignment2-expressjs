import express, { type Application, type Request, type Response } from "express";
import sendResponse from "./utils/sendResponse";

const app: Application = express();

app.use(express.json());

app.get("/", (req: Request, res: Response) => {
    sendResponse(res, {
        statusCode: 200,
        success: true,
        message: "This is Root Route"
    });
});

export default app;