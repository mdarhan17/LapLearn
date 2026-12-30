// The brand lives in one file: laplearn/brand.config.json
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { serverDir } from './env.js';

export const brand = JSON.parse(readFileSync(path.join(serverDir, '..', 'brand.config.json'), 'utf8'));
