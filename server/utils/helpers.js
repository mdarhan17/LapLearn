import crypto from 'node:crypto';
import { env } from '../config/env.js';

// Compare two ids safely (ObjectId or text, populated or not).
export const sameId = (a, b) => Boolean(a && b) && String(a._id || a) === String(b._id || b);

// Reads ?page= and ?limit= from the address.
export function getPage(req, defaultLimit = 12) {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || defaultLimit));
  return { page, limit, skip: (page - 1) * limit };
}

export const pageResult = (items, total, { page, limit }) => ({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });

// Makes a safe "contains this text" search. Special characters are escaped.
export function contains(text) {
  return new RegExp(String(text).trim().slice(0, 60).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
}

// Short random code such as 7F3K9QPA (no confusing letters like O or I).
export function randomCode(length = 8) {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length }, () => letters[crypto.randomInt(letters.length)]).join('');
}

// Day text such as 2026-01-31 in the time zone of the college.
export const dayText = (date = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: env.timezone }).format(date);

export const niceDate = (date) =>
  new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: env.timezone }).format(new Date(date));

export const niceDateTime = (date) =>
  new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: env.timezone }).format(new Date(date));

export const money = (value) => 'Rs. ' + Number(value || 0).toLocaleString('en-IN');
