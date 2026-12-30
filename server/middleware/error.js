import fs from 'node:fs/promises';
import multer from 'multer';
import { ZodError } from 'zod';
import { env } from '../config/env.js';

export function notFound(req, res) {
  res.status(404).json({ message: 'This address does not exist.' });
}

// The one central error handler. Every error in the API ends here.
// eslint-disable-next-line no-unused-vars
export async function errorHandler(error, req, res, next) {
  // Remove an uploaded file when its request failed.
  if (req.file?.path) await fs.rm(req.file.path, { force: true });

  let status = error.status || 500;
  let message = error.message;
  let fields;

  if (error instanceof ZodError) {
    status = 400;
    fields = Object.fromEntries(error.issues.map((issue) => [issue.path.join('.'), issue.message]));
    const first = error.issues[0];
    message = first.path.length ? `${first.path.join('.')}: ${first.message}` : first.message;
  } else if (error instanceof multer.MulterError) {
    status = 400;
    message = error.code === 'LIMIT_FILE_SIZE' ? 'This file is too large.' : 'The file could not be uploaded.';
  } else if (error.name === 'CastError') {
    status = 400;
    message = 'Invalid id in the request.';
  } else if (error.name === 'ValidationError') {
    status = 400;
  } else if (error.code === 11000) {
    status = 409;
    message = 'This record already exists.';
  } else if (error.type === 'entity.parse.failed') {
    message = 'The request is not valid JSON.';
  }

  if (status >= 500) {
    console.error(error);
    if (status === 500) message = env.isProduction ? 'Something went wrong on the server.' : error.message;
  }
  if (res.headersSent) return res.end();
  res.status(status).json({ message, fields });
}
