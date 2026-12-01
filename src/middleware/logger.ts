import type { NextFunction, Request, Response } from "express";

const logger = (req: Request, res: Response, next: NextFunction) => {
    const log = `Method : ${req.method} | URL : ${req.url} | Time : ${Date.now()}`;
    console.log(log);

    next();
};
export default logger;