// Validation rules for the Movies resource.
const MIN_YEAR = 1888;
const ALLOWED_FIELDS = ['title', 'genre', 'year', 'rating'];
const REQUIRED_FIELDS = ['title', 'genre'];

// Checks one field. Returns the cleaned value, or undefined if it is invalid
// (in that case a message is added to the errors array).
function checkField(field, value, errors) {
  switch (field) {
    case 'title':
    case 'genre':
      if (typeof value !== 'string' || value.trim() === '') {
        errors.push(`${field} must be a non-empty string`);
        return undefined;
      }
      return value.trim();

    case 'year': {
      const currentYear = new Date().getFullYear();
      if (!Number.isInteger(value) || value < MIN_YEAR || value > currentYear) {
        errors.push(`year must be an integer between ${MIN_YEAR} and ${currentYear}`);
        return undefined;
      }
      return value;
    }

    case 'rating':
      if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 10) {
        errors.push('rating must be a number between 0 and 10');
        return undefined;
      }
      return value;

    default:
      return undefined;
  }
}

// partial = false: POST and PUT (required fields must be present).
// partial = true:  PATCH (only the fields that were sent are checked).
// Returns all errors found and the cleaned data. Unknown fields
// (id, createdAt, updatedAt, anything else) are never copied to `data`.
function validateMovie(body, partial = false) {
  const errors = [];
  const data = {};

  for (const field of ALLOWED_FIELDS) {
    if (!Object.hasOwn(body, field)) {
      if (!partial && REQUIRED_FIELDS.includes(field)) {
        errors.push(`${field} is required`);
      }
      continue;
    }
    const value = checkField(field, body[field], errors);
    if (value !== undefined) {
      data[field] = value;
    }
  }

  if (partial && !ALLOWED_FIELDS.some((field) => Object.hasOwn(body, field))) {
    errors.push(`at least one of these fields must be provided: ${ALLOWED_FIELDS.join(', ')}`);
  }

  return { errors, data };
}

module.exports = { validateMovie };
