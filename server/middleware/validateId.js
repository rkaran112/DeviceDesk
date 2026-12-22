import mongoose from 'mongoose';
import ApiError from '../utils/ApiError.js';

// Runs for every route that has an :id parameter.
export default function validateId(req, res, next, id) {
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, 'Invalid ID format');
  }
  next();
}
