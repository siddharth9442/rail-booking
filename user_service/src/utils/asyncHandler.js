function asyncHandler (req, res, next) {
    Promise.resolve(asyncHandler(req, res, next)).catch(next);
}

export default asyncHandler;