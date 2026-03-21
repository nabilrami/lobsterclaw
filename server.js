#!/usr/bin/env node
// Production server: serves dist/ static files + /api/run & /api/stop bridge.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const os = require('os');
const crypto = require('crypto');

const PORT = process.env.PORT || 8080;
const DIST = path.join(__dirname, 'dist');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
};

let currentRun = null;

function readBody(req) {
  return new Promise((resolve) => {
    let b = '';
    req.on('data', (d) => (b += d));
    req.on('end', () => resolve(b));
  });
}

function jsonRes(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

http.createServer(async (req, res) => {
  // Bridge API
  if (req.method === 'POST' && req.url === '/api/run') {
    let params;
    try { params = JSON.parse(await readBody(req)); }
    catch { return jsonRes(res, 400, { error: 'Invalid JSON' }); }

    const { yaml, workflowName, agentId } = params;
    if (!yaml) return jsonRes(res, 400, { error: 'yaml required' });

    const id = crypto.randomBytes(4).toString('hex');
    const tmpFile = path.join(os.tmpdir(), `lobsterclaw-${workflowName || 'workflow'}-${id}.yaml`);
    fs.writeFileSync(tmpFile, yaml, 'utf8');

    console.log(`🦞 [run] agent=${agentId || 'main'}  tmp=${tmpFile}`);
    const proc = execFile(
      'openclaw',
      ['agent', '--agent', agentId || 'main', '--message', `lobster run --file ${tmpFile}`, '--json'],
      { maxBuffer: 10 * 1024 * 1024 },
      (err, stdout) => {
        currentRun = null;
        try { fs.unlinkSync(tmpFile); } catch {}
        if (err?.killed) return jsonRes(res, 200, { stopped: true });
        if (err) return jsonRes(res, 200, { error: err.message });
        try {
          const p = JSON.parse(stdout);
          jsonRes(res, 200, { output: p?.result?.payloads?.[0]?.text ?? stdout });
        } catch { jsonRes(res, 200, { output: stdout }); }
      },
    );
    currentRun = { proc, tmpFile };
    return;
  }

  if (req.method === 'POST' && req.url === '/api/stop') {
    let params = {};
    try { params = JSON.parse(await readBody(req)); } catch {}
    if (currentRun) {
      try { currentRun.proc.kill('SIGTERM'); } catch {}
      try { fs.unlinkSync(currentRun.tmpFile); } catch {}
      currentRun = null;
    }
    for (const id of (params.agentIds || [])) {
      execFile('openclaw', ['agent', '--agent', id, '--message', '/stop'], () => {});
    }
    return jsonRes(res, 200, { stopped: true });
  }

  // Static files — SPA fallback to index.html
  const urlPath = req.url.split('?')[0];
  let filePath = path.join(DIST, urlPath);
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(DIST, 'index.html');
  }
  const ext = path.extname(filePath);
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);

}).listen(PORT, () => {
  console.log(`🦞 LobsterClaw running on http://localhost:${PORT}`);
});
