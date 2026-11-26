const http = require('node:http');
const os = require('node:os');

const PORT = Number(process.env.PORT) || 8080;
const APP_VERSION = process.env.APP_VERSION || '1.0.0';
const APP_ENV = process.env.NODE_ENV || 'production';

function getInfoPayload() {
  return {
    app: 'eb-docker-demo',
    version: APP_VERSION,
    environment: APP_ENV,
    hostname: os.hostname(),
    nodeVersion: process.version,
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  };
}

function renderHomePage(info) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Elastic Beanstalk Docker Demo</title>
  <style>
    :root { color-scheme: light dark; font-family: system-ui, -apple-system, sans-serif; }
    body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #0f172a; color: #e2e8f0; }
    .card { max-width: 560px; width: 90%; padding: 2rem; border-radius: 14px; background: #1e293b; border: 1px solid #334155; box-shadow: 0 20px 40px rgba(0,0,0,0.35); }
    h1 { margin-top: 0; font-size: 1.5rem; color: #38bdf8; }
    .badge { display: inline-block; padding: 0.25rem 0.65rem; border-radius: 999px; background: #065f46; color: #6ee7b7; font-size: 0.8rem; font-weight: 600; }
    dl { display: grid; grid-template-columns: auto 1fr; gap: 0.6rem 1.2rem; margin: 1.5rem 0; }
    dt { color: #94a3b8; font-weight: 600; }
    dd { margin: 0; font-family: ui-monospace, monospace; word-break: break-all; }
    .links { display: flex; gap: 1rem; margin-top: 1.25rem; }
    a { color: #38bdf8; text-decoration: none; font-weight: 500; }
    a:hover { text-decoration: underline; }
  </style>
</head>
<body>
  <main class="card">
    <span class="badge">RUNNING ON DOCKER</span>
    <h1>AWS Elastic Beanstalk Demo Web App</h1>
    <p>This containerized Node.js application is up and serving HTTP traffic.</p>
    <dl>
      <dt>Application</dt><dd>${info.app}</dd>
      <dt>Version</dt><dd>${info.version}</dd>
      <dt>Environment</dt><dd>${info.environment}</dd>
      <dt>Container / Host</dt><dd>${info.hostname}</dd>
      <dt>Node.js</dt><dd>${info.nodeVersion}</dd>
      <dt>Server Time</dt><dd>${info.timestamp}</dd>
    </dl>
    <div class="links">
      <a href="/health">/health</a>
      <a href="/api/info">/api/info</a>
    </div>
  </main>
</body>
</html>`;
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload, null, 2);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

function createAppServer() {
  return http.createServer((req, res) => {
    const urlPath = (req.url || '/').split('?')[0];

    if (req.method === 'GET' && urlPath === '/') {
      const html = renderHomePage(getInfoPayload());
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Length': Buffer.byteLength(html),
      });
      res.end(html);
      return;
    }

    if (req.method === 'GET' && urlPath === '/health') {
      sendJson(res, 200, {
        status: 'ok',
        uptimeSeconds: Math.floor(process.uptime()),
        timestamp: new Date().toISOString(),
      });
      return;
    }

    if (req.method === 'GET' && urlPath === '/api/info') {
      sendJson(res, 200, getInfoPayload());
      return;
    }

    sendJson(res, 404, { error: 'Not Found', path: urlPath });
  });
}

if (require.main === module) {
  const server = createAppServer();
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });

  const shutdown = () => {
    server.close(() => process.exit(0));
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

module.exports = { createAppServer, getInfoPayload };
