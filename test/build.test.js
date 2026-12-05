import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';

test('build generates the expected release files', () => {
  const result = spawnSync('npm', ['run', 'build'], {
    encoding: 'utf8'
  });

  assert.equal(result.status, 0, result.stderr);

  assert.ok(existsSync('dist/index.html'));
  assert.ok(existsSync('dist/assets/app.js'));
  assert.ok(existsSync('dist/assets/app.css'));
  assert.ok(existsSync('dist/build-info.json'));
});

test('build metadata contains application information', async () => {
  const content = await readFile('dist/build-info.json', 'utf8');
  const metadata = JSON.parse(content);

  assert.equal(metadata.application, 'Fieldbook');
  assert.equal(metadata.version, '1.0.0');
  assert.equal('builtAt' in metadata, false);
  assert.equal('nodeVersion' in metadata, false);
});