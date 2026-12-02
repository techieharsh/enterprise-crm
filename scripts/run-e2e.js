const { spawn } = require('child_process');
const http = require('http');
const path = require('path');
const fs = require('fs');

const PORT = 3333;
const BASE_URL = `http://127.0.0.1:${PORT}`;

function preCreateNextDirs() {
  const root = path.join(__dirname, '..');
  const baseAppDir = path.join(root, 'app');
  
  const getSubdirs = (dir) => {
    let results = [];
    try {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const entry of entries) {
        if (entry.isDirectory()) {
          const full = path.join(dir, entry.name);
          const rel = path.relative(baseAppDir, full);
          results.push(rel);
          results = results.concat(getSubdirs(full));
        }
      }
    } catch (e) {}
    return results;
  };

  const appSubdirs = ['', ...getSubdirs(baseAppDir)];
  const prefixes = [
    path.join(root, '.next', 'static', 'chunks', 'app'),
    path.join(root, '.next', 'server', 'app'),
    path.join(root, '.next', 'types', 'app'),
  ];

  for (const prefix of prefixes) {
    for (const sub of appSubdirs) {
      fs.mkdirSync(path.join(prefix, sub), { recursive: true });
    }
  }
  console.log('[E2E Runner] Pre-created Next.js build directories to prevent parallel mkdir race conditions.');
}

function waitForUrl(url, timeoutMs = 60000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    function tryConnect() {
      const req = http.get(url, (res) => {
        res.resume();
        resolve(res.statusCode);
      });
      req.on('error', () => {
        if (Date.now() - start > timeoutMs) {
          reject(new Error(`Server at ${url} did not respond within ${timeoutMs}ms`));
        } else {
          setTimeout(tryConnect, 500);
        }
      });
      req.setTimeout(2000, () => {
        req.destroy();
        if (Date.now() - start > timeoutMs) {
          reject(new Error(`Server at ${url} timed out`));
        } else {
          setTimeout(tryConnect, 500);
        }
      });
    }
    tryConnect();
  });
}

async function main() {
  preCreateNextDirs();

  console.log(`[E2E Runner] Starting Next.js dev server on ${BASE_URL}...`);
  const nextBin = path.join(__dirname, '..', 'node_modules', 'next', 'dist', 'bin', 'next');
  
  const server = spawn(process.execPath, [nextBin, 'dev', '-p', String(PORT), '-H', '127.0.0.1'], {
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });

  server.stdout.on('data', (d) => {
    const text = d.toString();
    if (text.includes('Ready in') || text.includes('Compiled') || text.includes('Failed')) {
      process.stdout.write(`[Next.js] ${text}`);
    }
    if (text.includes('Ready in')) {
      preCreateNextDirs();
    }
  });

  server.stderr.on('data', (d) => {
    const text = d.toString();
    if (!text.includes('ExperimentalWarning')) {
      process.stderr.write(`[Next.js Err] ${text}`);
    }
  });

  const cleanup = () => {
    try {
      console.log('\n[E2E Runner] Stopping Next.js server...');
      server.kill('SIGTERM');
      server.kill('SIGKILL');
    } catch (e) {}
  };

  process.on('SIGINT', () => { cleanup(); process.exit(1); });
  process.on('SIGTERM', () => { cleanup(); process.exit(1); });
  process.on('exit', cleanup);

  try {
    console.log('[E2E Runner] Waiting for server readiness...');
    await waitForUrl(`${BASE_URL}/api/auth/login`, 45000);
    preCreateNextDirs();
    console.log('[E2E Runner] Server is ready! Pre-warming routes sequentially...');
    for (const route of ['/login', '/', '/deals', '/invoices', '/projects', '/portal']) {
      await waitForUrl(`${BASE_URL}${route}`, 45000);
    }
    console.log('[E2E Runner] Application routes pre-warmed successfully.');

    const extraArgs = process.argv.slice(2);
    const playwrightCli = path.join(__dirname, '..', 'node_modules', '@playwright', 'test', 'cli.js');

    const playwrightArgs = [playwrightCli, 'test', ...extraArgs];
    console.log(`[E2E Runner] Executing Playwright: node ${playwrightArgs.join(' ')}`);

    const env = {
      ...process.env,
      BASE_URL,
    };

    const pw = spawn(process.execPath, playwrightArgs, {
      stdio: 'inherit',
      env,
      windowsHide: true,
    });

    pw.on('close', (code) => {
      cleanup();
      process.exit(code || 0);
    });
  } catch (err) {
    console.error('[E2E Runner] Failed during startup:', err.message);
    cleanup();
    process.exit(1);
  }
}

main();
