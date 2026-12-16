import { execFileSync } from 'node:child_process';
import { chmod, copyFile, mkdir, mkdtemp, rename, rm } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sources, verifyFile, verifyRuntime } from './integrity.mjs';

const cache = process.argv[2] && resolve(process.argv[2]);
process.chdir(fileURLToPath(new URL('../', import.meta.url)));
const work = await mkdtemp('.assemble-');
const stage = join(work, 'runtime');
const prefix = 'data/data/com.termux/files/usr';

async function stageFile(from, file, mode = 0o644) {
  const dest = join(stage, file);
  await mkdir(dirname(dest), { recursive: true });
  await copyFile(from, dest);
  await chmod(dest, mode);
}

try {
  for (const [name, source] of Object.entries(sources)) {
    const deb = join(cache ?? work, name + '.deb');
    if (!cache) {
      execFileSync('curl', ['--proto', '=https', '--proto-redir', '=https', '-fsSL',
        '--retry', '2', '--max-time', '300', '-A', 'codex-astra-termux-builder/1',
        '-o', deb, source.url], { stdio: 'inherit' });
    }
    await verifyFile(deb, source.sha256);
    const dir = join(work, name);
    execFileSync('dpkg-deb', ['-x', deb, dir]);
    for (const file of Object.keys(source.files)) {
      await stageFile(join(dir, prefix, file), file, file.startsWith('bin/') ? 0o755 : 0o644);
    }
  }
  for (const name of ['LICENSE', 'NOTICE']) {
    await stageFile(join(work, 'codex', prefix, 'share/doc/codex', name), 'licenses/Codex-' + name);
  }
  await stageFile('licenses/OpenSSL-LICENSE', 'licenses/OpenSSL-LICENSE');
  await verifyRuntime(stage);
  // Replace generated files only after all payloads and notices are present.
  await rm('runtime', { recursive: true, force: true });
  await rename(stage, 'runtime');
} finally {
  await rm(work, { recursive: true, force: true });
}
