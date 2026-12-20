import { ApiError } from "../utils/error.js";
import logger from "../config/logger.js";

const errorMiddleware = (err, req, res, next) => {
    if(err instanceof ApiError) {
        logger.warn('Request Failed', {
            error: err.message,
            code: err.code,
            statusCode: err.statusCode,
            path: req.path,
            method: req.method
        });

        return res.status(err.statusCode).json({
            success: false,
            error: err.error,
            message: err.message
        })
    }

    // unexpected error
    logger.error('Unhandled Error', {
        error: err.message,
        stack: err.stack,
        path: err.path,
        method: 'Internal Server Error'
    });
};

export default errorMiddleware;