import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';

test('API returns healthy status', async () => {
  const port = 3107;

  const server = spawn(
    process.execPath,
    ['src/server/index.js'],
    {
      env: { ...process.env, PORT: String(port) },
      stdio: 'ignore'
    }
  );

  try {
    let response;

    for (let attempt = 0; attempt < 30; attempt++) {
      try {
        response = await fetch(`http://127.0.0.1:${port}/api/status`);
        break;
      } catch {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    }

    assert.ok(response, 'API server did not start');
    assert.equal(response.status, 200);

    const data = await response.json();
    assert.equal(data.application, 'Fieldbook');
    assert.equal(data.status, 'healthy');
  } finally {
    server.kill();
  }
});