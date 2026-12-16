// Shared HTTP errors. Messages on HttpError are safe to show to clients.
// Database and runtime details stay in logs via `cause`.

export class HttpError extends Error {
  constructor(status, message, { details, cause } = {}) {
    super(message);
    this.name = "HttpError";
    this.status = status;
    this.details = details;
    this.expose = true;
    if (cause) this.cause = cause;
  }
}

export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

/** Log a database failure and return a client-safe 500. */
export function dbFail(error, message = "Something went wrong. Please try again.") {
  console.error(message, error);
  return new HttpError(500, message, { cause: error });
}

export function parseJson(raw, fallback = {}) {
  if (raw == null || raw === "") return fallback;
  if (typeof raw === "object") return raw;
  try {
    const value = JSON.parse(raw);
    return value && typeof value === "object" ? value : fallback;
  } catch (err) {
    console.error("Invalid JSON column value", err);
    return fallback;
  }
}
