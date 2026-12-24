/**
 * Logs what went wrong and where, and nothing else.
 * Errors from Stream and Clerk also carry the whole request, with a signed admin token in it. That must never reach a log.
 */
export const logError = (where, error) => console.error(where, error?.stack || String(error));
