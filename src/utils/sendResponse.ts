import type { Response } from "express";
import type { TReponse } from "../types";

const sendResponse = <T>(res: Response, data: TReponse<T>) => {
    res.status(data.statusCode).json({
        success: data.success,
        message: data.message,
        data: data.data,
        error: data.error,
    });
};

export default sendResponse;
