import path from 'node:path';
import { StoredFile } from '../models/index.js';
import { canOpenFile, privateDir } from '../utils/files.js';
import HttpError from '../utils/HttpError.js';

// Every private file is sent from here, after the access check.
export async function openFile(req, res) {
  const file = await StoredFile.findById(req.params.id);
  if (!file) throw new HttpError(404, 'File not found.');
  if (!(await canOpenFile(req.user, file))) throw new HttpError(403, 'You do not have access to this file.');
  res.type(file.mimeType);
  res.setHeader('Cache-Control', 'private, no-store');
  res.download(path.join(privateDir, path.basename(file.storedName)), file.originalName, (error) => {
    if (error && !res.headersSent) res.status(404).json({ message: 'This file is missing on the server.' });
  });
}
