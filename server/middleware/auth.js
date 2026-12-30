import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/index.js';
import HttpError from '../utils/HttpError.js';

export const createToken = (user) => jwt.sign({ id: user._id, v: user.tokenVersion || 0 }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });

// Checks a login token and returns the user. Also used by the chat socket.
export async function getUserFromToken(token) {
  let data;
  try {
    data = jwt.verify(token, env.jwtSecret);
  } catch {
    throw new HttpError(401, 'Your login has expired. Please log in again.');
  }
  const user = await User.findById(data.id).select('+tokenVersion');
  if (!user || user.tokenVersion !== data.v) throw new HttpError(401, 'Please log in again.');
  if (!user.isActive) throw new HttpError(403, 'Your account is deactivated. Please contact the admin.');
  return user;
}

const readToken = (req) => (req.headers.authorization || '').replace(/^Bearer /, '');

// The user must be logged in.
export async function protect(req, res, next) {
  const token = readToken(req);
  if (!token) throw new HttpError(401, 'Please log in first.');
  req.user = await getUserFromToken(token);
  next();
}

// Public pages: adds req.user when somebody is logged in, but never stops a visitor.
export async function optionalUser(req, res, next) {
  try {
    if (readToken(req)) req.user = await getUserFromToken(readToken(req));
  } catch {
    // visitor
  }
  next();
}

// Example: allow('admin', 'trainer')
export const allow = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) throw new HttpError(403, 'You do not have permission to do this.');
  next();
};
