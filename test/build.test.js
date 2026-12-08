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

test('build metadata contains application information and a valid execution timestamp', async () => {
  const beforeBuild = Date.now();
  const result = spawnSync('npm', ['run', 'build'], {
  encoding: 'utf8'
  });
  assert.equal(result.status, 0, result.stderr);
  const content = await readFile('dist/build-info.json', 'utf8');
  const metadata = JSON.parse(content);
  const builtAt = Date.parse(metadata.builtAt);
  assert.equal(metadata.application, 'Fieldbook');
  assert.equal(metadata.version, '2.0.0');
  assert.ok(metadata.nodeVersion);
  assert.ok(Number.isFinite(builtAt), 'builtAt must be a valid date');
  assert.ok(
  builtAt >= beforeBuild && builtAt <= Date.now(),
  'builtAt must fall within this build execution window'
  );
  });