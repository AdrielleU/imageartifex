// The editor's HTTP server must refuse requests driven by other websites (CSRF, DNS rebinding).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { serve, rejectForeignRequest } from '../src/server.js';
import { initProject } from '../src/store.js';

function request(port, { method = 'GET', path: p = '/api/projects', headers = {} } = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port, method, path: p, headers }, res => {
      let body = ''; res.on('data', d => { body += d; }); res.on('end', () => resolve({ status: res.statusCode, body }));
    });
    req.on('error', reject); req.end(method === 'POST' ? '{}' : undefined);
  });
}

test('server: same-machine tools allowed, other sites refused', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'artifex-guard-'));
  const dir = path.join(root, 'demo');
  await initProject(dir, { width: 10, height: 10, background: '#ffffff' });
  const server = serve(dir, { port: 0 });
  await new Promise(r => server.once('listening', r));
  const port = server.address().port, me = `127.0.0.1:${port}`;
  try {
    assert.equal((await request(port, { headers: { host: me } })).status, 200, 'curl-style request (no Origin) works');
    assert.equal((await request(port, { headers: { host: `localhost:${port}`, origin: `http://localhost:${port}`, 'sec-fetch-site': 'same-origin' } })).status, 200, 'the editor page itself works');
    assert.equal((await request(port, { method: 'POST', path: '/api/ops', headers: { host: me, origin: 'https://evil.example' } })).status, 403, 'cross-site POST (CSRF) refused');
    assert.equal((await request(port, { method: 'POST', path: '/api/upload', headers: { host: me, 'sec-fetch-site': 'cross-site' } })).status, 403, 'Sec-Fetch-Site cross-site refused');
    assert.equal((await request(port, { headers: { host: `evil.example:${port}` } })).status, 403, 'DNS rebinding (foreign Host) refused');
    assert.equal((await request(port, { headers: { host: me, origin: 'null' } })).status, 403, 'opaque origin refused');
  } finally {
    server.close(); fs.rmSync(root, { recursive: true, force: true });
  }
});

test('rejectForeignRequest: non-loopback bind keeps the Origin check', () => {
  const req = h => ({ headers: h });
  assert.equal(rejectForeignRequest(req({ host: '192.0.2.5:4747' }), { host: '0.0.0.0', port: 4747 }), null);
  assert.equal(rejectForeignRequest(req({ host: '192.0.2.5:4747', origin: 'http://192.0.2.5:4747' }), { host: '0.0.0.0', port: 4747 }), null);
  assert.equal(rejectForeignRequest(req({ host: '192.0.2.5:4747', origin: 'https://evil.example' }), { host: '0.0.0.0', port: 4747 }), 'origin');
});
