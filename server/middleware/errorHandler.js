import ApiError from '../utils/ApiError.js';

export function notFound(req, res) {
  throw new ApiError(404, `Route not found: ${req.method} ${req.path}`);
}

function getFieldErrors(validationError) {
  const errors = {};
  for (const [field, error] of Object.entries(validationError.errors)) {
    errors[field] = error.name === 'CastError' ? 'Invalid value' : error.message;
  }
  return errors;
}

// MongoDB uses code 11000 when a unique index rejects a write.
function getDuplicateMessage(error) {
  if (error.keyPattern?.deviceId) return 'This device has already been checked out.';
  if (error.keyPattern?.serialNumber) return 'A device with this serial number already exists.';
  return 'This record already exists.';
}

// Every error in the app ends here. Express knows this is an error handler
// because it has four parameters.
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({ success: false, message: err.message });
  }

  if (err.name === 'ValidationError') {
    const errors = getFieldErrors(err);
    return res.status(400).json({ success: false, message: Object.values(errors)[0], errors });
  }

  if (err.code === 11000) {
    return res.status(409).json({ success: false, message: getDuplicateMessage(err) });
  }

  // Errors raised by express.json(): malformed or oversized request bodies.
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'Request body is not valid JSON' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ success: false, message: 'Request body is too large' });
  }

  // Unknown error: log the details here, but never send them to the client.
  console.error(err);
  res.status(500).json({ success: false, message: 'Something went wrong. Please try again.' });
}
