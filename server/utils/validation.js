import ApiError from './ApiError.js';

// Check JSON types before Mongoose converts numbers and booleans to strings.
export function checkTextFields(body, fields) {
  for (const name of fields) {
    if (body?.[name] !== undefined && typeof body[name] !== 'string') {
      throw new ApiError(400, name + ' must be text');
    }
  }
}

export function checkFilter(value, allowed, name) {
  if (value && !allowed.includes(value)) {
    throw new ApiError(400, 'Invalid ' + name + ' filter');
  }
}
