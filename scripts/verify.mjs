import { verifyRuntime } from './integrity.mjs';
import { fileURLToPath } from 'node:url';

await verifyRuntime(fileURLToPath(new URL('../runtime/', import.meta.url)));
