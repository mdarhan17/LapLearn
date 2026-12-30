import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import multer from 'multer';
import { env } from '../config/env.js';
import HttpError from '../utils/HttpError.js';
import { privateDir, publicDir } from '../utils/files.js';

const IMAGES = ['.png', '.jpg', '.jpeg', '.webp'];
const DOCUMENTS = ['.pdf', '.ppt', '.pptx', '.doc', '.docx', '.zip'];

// The first bytes of a file show its real type. A renamed .exe is stopped here.
const SIGNATURES = {
  '.pdf': ['25504446'],
  '.png': ['89504e47'],
  '.jpg': ['ffd8ff'],
  '.jpeg': ['ffd8ff'],
  '.webp': ['52494646'],
  '.zip': ['504b'],
  '.docx': ['504b'],
  '.pptx': ['504b'],
  '.doc': ['d0cf11e0'],
  '.ppt': ['d0cf11e0'],
};

const makeStorage = (folder) =>
  multer.diskStorage({
    destination: folder,
    // A random name on the disk. The original name is saved in the database.
    filename: (req, file, done) => done(null, crypto.randomUUID() + path.extname(file.originalname).toLowerCase()),
  });

function makeUpload(folder, extensions, maxMb) {
  return multer({
    storage: makeStorage(folder),
    limits: { fileSize: maxMb * 1024 * 1024, files: 1 },
    fileFilter: (req, file, done) => {
      file.originalname = Buffer.from(file.originalname, 'latin1').toString('utf8');
      const ok = extensions.includes(path.extname(file.originalname).toLowerCase());
      done(ok ? null : new HttpError(400, `This file type is not allowed. Use: ${extensions.join(' ')}`), ok);
    },
  });
}

// Runs after multer: compares the first bytes with the file extension.
async function checkContent(req, res, next) {
  if (!req.file) return next();
  const handle = await fs.open(req.file.path);
  const { buffer } = await handle.read(Buffer.alloc(8), 0, 8, 0);
  await handle.close();
  const allowed = SIGNATURES[path.extname(req.file.filename)];
  if (!allowed.some((start) => buffer.toString('hex').startsWith(start))) {
    throw new HttpError(400, 'The content of this file does not match its type.');
  }
  next();
}

// Study material, submissions, chat files and reports. Kept private.
export const uploadFile = [makeUpload(privateDir, [...IMAGES, ...DOCUMENTS], env.maxFileMb).single('file'), checkContent];
// Resume: PDF or Word, up to 5 MB. Kept private.
export const uploadResume = [makeUpload(privateDir, ['.pdf', '.doc', '.docx'], 5).single('file'), checkContent];
// Profile photos and course thumbnails, up to 3 MB. These are public.
export const uploadImage = [makeUpload(publicDir, IMAGES, 3).single('file'), checkContent];
