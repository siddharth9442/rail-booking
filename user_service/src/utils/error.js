class ApiError extends Error {
    constructor(message, statusCode, code) {
        super(message);
        this.statusCode = statusCode;
        this.code = code;
        Error.captureStackTrace(this, this.constructor)
    }
}

class BadRequestError extends ApiError {
    constructor(message, code = "BAD REQUEST") {
        super(message, 400, code);
    }
}

class UnauthorizedError extends ApiError {
    constructor(message, code = "UNAUTHORIZED") {
        super(message, 401, code);
    }
}

class ForbiddenError extends ApiError {
    constructor(message, code = "FORBIDDEN") {
        super(message, 403, code);
    }
}

class NotFoundError extends ApiError {
    constructor(message, code = "NOT_FOUND") {
        super(message, 404, code);
    }
}

class ConflictError extends ApiError {
    constructor(message, code = "CONFLICT") {
        super(message, 409, code);
    }
}

class TooManyRequestsError extends ApiError {
    constructor(message, code = "TOO_MANY_REQUESTS") {
        super(message, 429, code);
    }
}

class InternalServerError extends ApiError {
    constructor(message = "Internal Server Error", code = "SERVER_ERROR") {
        super(message, 500, code);
    }
}


export {
    ApiError,
    BadRequestError,
    UnauthorizedError,
    ForbiddenError,
    NotFoundError,
    ConflictError,
    TooManyRequestsError,
    InternalServerError
};