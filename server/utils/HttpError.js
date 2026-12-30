// Throw this anywhere: throw new HttpError(404, 'Course not found')
// The central error handler turns it into a JSON reply.
export default class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
