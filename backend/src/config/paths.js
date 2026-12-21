import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const ROOT_DIR = path.resolve(__dirname, '../..');
export const LOGS_DIR = path.join(ROOT_DIR, 'logs');
export const UPLOADS_DIR = path.join(ROOT_DIR, 'uploads');
