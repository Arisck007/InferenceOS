/** An expected failure, with a message that is safe to show to the caller. */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message)
  }
}

export function badRequest(message: string): HttpError {
  return new HttpError(400, 'bad_request', message)
}
