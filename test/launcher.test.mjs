import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, copyFileSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { verifyFile } from '../scripts/integrity.mjs';

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'astra launcher '));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const root = join(dir, 'module');
  for (const subdir of ['bin', 'runtime/bin', 'runtime/lib']) {
    mkdirSync(join(root, subdir), { recursive: true });
  }
  copyFileSync('bin/codex-astra', join(root, 'bin/codex-astra'));
  const link = join(dir, 'codex-astra');
  symlinkSync('module/bin/codex-astra', link);
  const helper = join(root, 'runtime/bin/codex-code-mode-host');
  writeFileSync(helper, '', { mode: 0o755 });
  for (const lib of ['crypto', 'ssl']) writeFileSync(join(root, 'runtime/lib/lib' + lib + '.so.4'), '');
  writeFileSync(join(root, 'runtime/bin/codex'), [
    '#!/bin/sh', 'test -d "${LD_LIBRARY_PATH%%:*}" || exit 6',
    'printf "%s\\n" "$@"', 'exit 23', ''
  ].join('\n'), { mode: 0o755 });
  const run = (...args) => spawnSync('/bin/sh', [link, ...args], { encoding: 'utf8' });
  return { helper, run };
}

test('npm symlink, spaces, literal arguments, and exit code', (t) => {
  const { run } = fixture(t);
  const result = run('exec', 'prompt with spaces * $(echo unchanged)');
  assert.equal(result.status, 23, result.stderr);
  assert.equal(result.stdout, '--model\ngpt-6.3-astra\nexec\nprompt with spaces * $(echo unchanged)\n');
  assert.equal(run().stdout, '--model\ngpt-6.3-astra\n');
  assert.equal(run('--', '--model').stdout, '--model\ngpt-6.3-astra\n--\n--model\n');
});

test('explicit choices take precedence', (t) => {
  const { run } = fixture(t);
  for (const args of [['-m', 'other'], ['--model=other'], ['exec', '--model', 'other'],
    ['--profile', 'demo'], ['--oss'], ['-c', 'model="other"']]) {
    assert.equal(run(...args).stdout, args.join('\n') + '\n');
  }
});

test('missing helper prevents launch', (t) => {
  const { run, helper } = fixture(t);
  chmodSync(helper, 0o644);
  const result = run();
  assert.equal(result.status, 1);
  assert.match(result.stderr, /codex-code-mode-host/);
});

test('archive verification rejects a bad digest', async () => {
  await assert.rejects(verifyFile('package.json', '0'.repeat(64)), /SHA-256 mismatch/);
});

test('a missing bundled library stops the launcher', (t) => {
  const { run, helper } = fixture(t);
  rmSync(join(helper, '../../lib/libssl.so.4'));
  const result = run('--version');
  assert.equal(result.status, 1);
  assert.match(result.stderr, /libssl\.so\.4/);
});
