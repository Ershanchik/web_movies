// Helpers: JSON responses, request body parsing and a custom error class.
const JSON_CONTENT_TYPE = 'application/json; charset=utf-8';
const MAX_BODY_SIZE = 1024 * 1024; // 1 MB

// An error that carries an HTTP status code. The server turns it into a response.
class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

function sendJson(res, status, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': JSON_CONTENT_TYPE,
    'Content-Length': Buffer.byteLength(body),
    ...extraHeaders,
  });
  res.end(body);
}

function sendNoContent(res) {
  res.writeHead(204);
  res.end();
}

// details is only passed for validation errors.
function sendError(res, status, message, details) {
  const error = { status, message };
  if (details) {
    error.details = details;
  }
  sendJson(res, status, { error });
}

// Reads the request stream chunk by chunk and returns the body as a string.
function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let tooLarge = false;

    req.on('data', (chunk) => {
      size += chunk.length;
      if (size <= MAX_BODY_SIZE) {
        chunks.push(chunk);
      } else {
        tooLarge = true;
      }
    });
    req.on('end', () => {
      if (tooLarge) {
        reject(new HttpError(400, 'Request body is too large'));
      } else {
        resolve(Buffer.concat(chunks).toString('utf8'));
      }
    });
    req.on('error', reject);
  });
}

// Reads and parses the body. Always returns a plain JSON object or throws a 400.
async function parseBody(req) {
  const text = await readBody(req);
  if (text.trim() === '') {
    throw new HttpError(400, 'Request body is empty');
  }

  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new HttpError(400, 'Invalid JSON in request body');
  }

  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new HttpError(400, 'Request body must be a JSON object');
  }
  return parsed;
}

module.exports = { HttpError, sendJson, sendNoContent, sendError, parseBody };
