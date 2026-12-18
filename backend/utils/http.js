// Express 4 needs rejected promises forwarded to its error middleware.
export function asyncHandler(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}
