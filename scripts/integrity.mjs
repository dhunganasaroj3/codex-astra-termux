import { createHash } from 'node:crypto';
import { createReadStream, readFileSync } from 'node:fs';
import { access, constants } from 'node:fs/promises';
import { join } from 'node:path';

export const sources = JSON.parse(readFileSync(new URL('../sources.json', import.meta.url)));

export async function verifyFile(file, digest) {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  if (hash.digest('hex') !== digest) throw new Error('SHA-256 mismatch for ' + file);
}

export async function verifyRuntime(root) {
  for (const source of Object.values(sources)) {
    for (const [file, digest] of Object.entries(source.files)) {
      const target = join(root, file);
      await verifyFile(target, digest);
      if (file.startsWith('bin/')) await access(target, constants.X_OK);
    }
  }
  for (const name of ['Codex-LICENSE', 'Codex-NOTICE', 'OpenSSL-LICENSE']) {
    await access(join(root, 'licenses', name), constants.R_OK);
  }
}
