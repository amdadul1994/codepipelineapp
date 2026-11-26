const test = require('node:test');
const assert = require('node:assert/strict');
const { createAppServer } = require('./server');

function request(server, path) {
  return new Promise((resolve, reject) => {
    const { port } = server.address();
    const http = require('node:http');
    const req = http.get(`http://127.0.0.1:${port}${path}`, (res) => {
      let body = '';
      res.on('data', (chunk) => {
        body += chunk;
      });
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body }));
    });
    req.on('error', reject);
  });
}

test('GET / returns HTML demo page', async () => {
  const server = createAppServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const res = await request(server, '/');
    assert.equal(res.status, 200);
    assert.match(res.headers['content-type'], /text\/html/);
    assert.match(res.body, /AWS Elastic Beanstalk Demo Web App/);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('GET /health returns status ok', async () => {
  const server = createAppServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const res = await request(server, '/health');
    assert.equal(res.status, 200);
    const json = JSON.parse(res.body);
    assert.equal(json.status, 'ok');
    assert.equal(typeof json.uptimeSeconds, 'number');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('GET /api/info returns metadata', async () => {
  const server = createAppServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const res = await request(server, '/api/info');
    assert.equal(res.status, 200);
    const json = JSON.parse(res.body);
    assert.equal(json.app, 'eb-docker-demo');
    assert.ok(json.hostname);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('GET /unknown returns 404', async () => {
  const server = createAppServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const res = await request(server, '/unknown');
    assert.equal(res.status, 404);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
