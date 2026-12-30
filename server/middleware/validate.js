import { z } from 'zod';

// Checks req.body with a zod schema. Unknown fields are removed.
export const validate = (schema) => (req, res, next) => {
  req.body = schema.parse(req.body ?? {});
  next();
};

// Small building blocks used in the route files
export const text = (max = 200, min = 1) => z.string().trim().min(min, min > 1 ? `Use at least ${min} characters` : 'This field is required').max(max, `Use at most ${max} characters`);
export const optionalText = (max = 2000) => z.string().trim().max(max, `Use at most ${max} characters`).optional();
export const id = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');
export const number = (min = 0, max = 10000000) => z.coerce.number().min(min, `Must be ${min} or more`).max(max, `Must be ${max} or less`);
export const date = z.coerce.date({ error: 'Choose a valid date' });

// Only http and https links. This blocks dangerous links such as javascript:
export const link = z.string().trim().max(500).regex(/^https?:\/\/[^\s]+\.[^\s]+/i, 'Enter a full link that starts with https://');
export const optionalLink = link.or(z.literal('')).optional();

// Forms with files send everything as text, so "true" must become true.
export const yesNo = z.union([z.boolean(), z.enum(['true', 'false']).transform((value) => value === 'true')]);

// Accepts a list, or a text separated by commas or new lines.
export const list = z
  .union([z.array(z.string()), z.string()])
  .transform((value) => (Array.isArray(value) ? value : value.split(/[\n,]/)).map((item) => item.trim()).filter(Boolean).slice(0, 30));
