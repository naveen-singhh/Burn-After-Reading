import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import app from '../src/app.js';
import { memorySecretStore } from '../src/services/memoryStore.js';

let server;
let baseUrl;

test.before((t, done) => {
  server = http.createServer(app);
  server.listen(0, () => {
    const address = server.address();
    baseUrl = `http://127.0.0.1:${address.port}`;
    done();
  });
});

test.after((t, done) => {
  memorySecretStore.clear();
  server.close(done);
});

test('POST /api/secrets - creates a new text secret successfully', async () => {
  const response = await fetch(`${baseUrl}/api/secrets`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ secret: 'Top secret passcode 9876' }),
  });

  const body = await response.json();

  assert.equal(response.status, 201);
  assert.equal(body.status, 'success');
  assert.ok(body.data.token);
  assert.equal(body.data.token.length, 64);
  assert.ok(body.data.retrievalUrl);
});

test('GET /api/secrets/:token - Burns text secret after first read (Read once = 200, Read twice = 404)', async () => {
  const message = 'One-time read sensitive text';

  const createRes = await fetch(`${baseUrl}/api/secrets`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ secret: message }),
  });
  const createBody = await createRes.json();
  const token = createBody.data.token;

  // Read 1: Success & Burn
  const firstReadRes = await fetch(`${baseUrl}/api/secrets/${token}`);
  const firstReadBody = await firstReadRes.json();

  assert.equal(firstReadRes.status, 200);
  assert.equal(firstReadBody.data.secret, message);

  // Read 2: 404 Not Found
  const secondReadRes = await fetch(`${baseUrl}/api/secrets/${token}`);
  const secondReadBody = await secondReadRes.json();

  assert.equal(secondReadRes.status, 404);
  assert.equal(secondReadBody.status, 'fail');
});

test('POST /api/secrets - creates secret with file attachment using FormData', async () => {
  const formData = new FormData();
  formData.append('secret', 'Attached file secret');
  const dummyFileContent = 'PDF-dummy-content-12345';
  const blob = new Blob([dummyFileContent], { type: 'text/plain' });
  formData.append('file', blob, 'test-document.txt');

  const response = await fetch(`${baseUrl}/api/secrets`, {
    method: 'POST',
    body: formData,
  });

  const body = await response.json();
  assert.equal(response.status, 201);
  assert.ok(body.data.token);

  // Retrieve file & burn
  const readRes = await fetch(`${baseUrl}/api/secrets/${body.data.token}`);
  const readBody = await readRes.json();

  assert.equal(readRes.status, 200);
  assert.equal(readBody.data.secret, 'Attached file secret');
  assert.ok(readBody.data.file);
  assert.equal(readBody.data.file.originalname, 'test-document.txt');
  assert.ok(readBody.data.file.data); // Base64 encoded data present

  // Verify second read returns 404 (file and text burned!)
  const secondReadRes = await fetch(`${baseUrl}/api/secrets/${body.data.token}`);
  assert.equal(secondReadRes.status, 404);
});

test('POST /api/secrets - fails when neither text nor file is provided', async () => {
  const response = await fetch(`${baseUrl}/api/secrets`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ secret: '   ' }),
  });

  const body = await response.json();

  assert.equal(response.status, 400);
  assert.equal(body.status, 'fail');
  assert.equal(body.message, 'Please provide either a secret message or attach a file');
});
