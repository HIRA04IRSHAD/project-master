// Run with: node --test tests/blueprint.test.js   (Node 18+, no dependencies)
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const net = require('net');
const { spawn } = require('child_process');
const bp = require('../scripts/blueprint.js');

const CLI = path.join(__dirname, '..', 'scripts', 'blueprint.js');
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'bp-test-'));
const statusOf = (dir) => Object.fromEntries(Object.entries(bp.readState(dir).stages).map(([k, v]) => [k, v.status]));
const PLANNING = ['plan', 'design', 'features', 'prd', 'trd', 'app-flow', 'ui-ux', 'schema'];

function lockAll(dir, ids) { for (const id of ids) { bp.cmdStart(dir, id); bp.cmdLock(dir, id); } }

test('dependency map: dependents are transitive and in stage order', () => {
  assert.deepEqual(bp.dependentsOf('ui-ux'), ['build', 'showcase']);
  assert.deepEqual(bp.dependentsOf('app-flow'), ['ui-ux', 'build', 'showcase']);
  assert.deepEqual(bp.dependentsOf('design'), ['features', 'prd', 'trd', 'app-flow', 'ui-ux', 'schema', 'build', 'showcase']);
  assert.deepEqual(bp.dependentsOf('showcase'), []);
});

test('unlock design: every locked downstream stage becomes stale, upstream untouched', () => {
  const dir = tmp();
  bp.cmdInit(dir, 'Cascade');
  lockAll(dir, PLANNING);
  bp.cmdStart(dir, 'build'); // draft, not locked
  const { staled } = bp.cmdUnlock(dir, 'design', 'Switching from Firebase to Supabase');
  assert.deepEqual(staled, ['features', 'prd', 'trd', 'app-flow', 'ui-ux', 'schema']);
  const s = statusOf(dir);
  assert.equal(s.plan, 'locked');
  assert.equal(s.design, 'draft');
  assert.equal(s.build, 'draft', 'draft stages are not marked stale');
  assert.equal(s.showcase, 'todo');
  const st = bp.readState(dir);
  assert.equal(st.current, 'design');
  const ev = st.history.at(-1);
  assert.equal(ev.action, 'unlock');
  assert.equal(ev.reason, 'Switching from Firebase to Supabase');
  assert.deepEqual(ev.staled, staled);
  assert.equal(st.stages.trd.staleBecause, 'design');
});

test('unlock a mid stage: only its own descendants go stale (transitively)', () => {
  const dir = tmp();
  bp.cmdInit(dir, 'Mid');
  lockAll(dir, [...PLANNING, 'build', 'showcase']);
  const { staled } = bp.cmdUnlock(dir, 'trd', 'Need a /api/export route');
  assert.deepEqual(staled, ['schema', 'build', 'showcase']);
  const s = statusOf(dir);
  for (const id of ['plan', 'design', 'features', 'prd', 'app-flow', 'ui-ux']) assert.equal(s[id], 'locked', id);
});

test('re-locking a stale stage clears stale markers; lock moves "current" to the next stale stage', () => {
  const dir = tmp();
  bp.cmdInit(dir, 'Relock');
  lockAll(dir, PLANNING);
  bp.cmdUnlock(dir, 'app-flow', 'inline rating');
  assert.equal(statusOf(dir)['ui-ux'], 'stale');
  bp.cmdLock(dir, 'app-flow');
  assert.equal(bp.readState(dir).current, 'ui-ux');
  bp.cmdLock(dir, 'ui-ux');
  const st = bp.readState(dir);
  assert.equal(st.stages['ui-ux'].status, 'locked');
  assert.equal(st.stages['ui-ux'].staleBecause, undefined);
});

test('validation: bad stage names, missing reason, unlocking a draft, profile keys', () => {
  const dir = tmp();
  bp.cmdInit(dir, 'Valid');
  assert.throws(() => bp.cmdStart(dir, 'deploy'), /Unknown stage "deploy"/);
  assert.throws(() => bp.cmdLock(dir, '../plan'), /Unknown stage/);
  bp.cmdStart(dir, 'plan');
  assert.throws(() => bp.cmdUnlock(dir, 'plan', 'x'), /not locked/);
  bp.cmdLock(dir, 'plan');
  assert.throws(() => bp.cmdUnlock(dir, 'plan', ''), /--reason/);
  assert.throws(() => bp.cmdUnlock(dir, 'plan', true), /--reason/);
  assert.throws(() => bp.cmdStart(dir, 'plan'), /locked/);
  assert.throws(() => bp.cmdProfile(dir, 'age', '20'), /level, hours, goal/);
  bp.cmdProfile(dir, 'hours', '8 h/week');
  assert.equal(bp.readState(dir).profile.hours, '8 h/week');
  assert.throws(() => bp.cmdInit(dir, 'Again'), /already exists/);
});

test('state.json is written atomically (valid JSON, no temp files left behind)', () => {
  const dir = tmp();
  bp.cmdInit(dir, 'Atomic');
  for (let i = 0; i < 25; i++) bp.cmdProfile(dir, 'goal', 'goal ' + i);
  const files = fs.readdirSync(path.join(dir, '.blueprint'));
  assert.ok(!files.some((f) => f.endsWith('.tmp')), files.join(','));
  assert.equal(JSON.parse(fs.readFileSync(path.join(dir, '.blueprint', 'state.json'), 'utf8')).profile.goal, 'goal 24');
});

// ------------------------------------------------------------- server

function get(port, p, opts = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port, path: p, method: opts.method || 'GET', headers: { Host: opts.host || `127.0.0.1:${port}` } }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks).toString('utf8') }));
    });
    req.on('error', reject);
    req.end();
  });
}

async function withServer(fn) {
  const root = tmp();
  const dir = path.join(root, 'proj');
  fs.mkdirSync(dir);
  bp.cmdInit(dir, 'Server');
  fs.writeFileSync(path.join(dir, '.blueprint', '01-plan.md'), '# Plan\n');
  fs.writeFileSync(path.join(dir, '.blueprint', 'showcase', 'poster.json'), '{"title":"x"}');
  fs.writeFileSync(path.join(dir, '.blueprint', 'showcase', 'shot.png'), Buffer.from([137, 80, 78, 71]));
  fs.writeFileSync(path.join(dir, '.blueprint', '.env'), 'SECRET=1');
  fs.writeFileSync(path.join(dir, 'secret.md'), 'TOP SECRET outside .blueprint');
  fs.writeFileSync(path.join(root, 'outside.md'), 'TOP SECRET outside project');
  try {
    fs.symlinkSync(path.join(root, 'outside.md'), path.join(dir, '.blueprint', 'link.md'));
  } catch (e) {
    // Windows only allows file symlinks for admins / Developer Mode. The junction test below covers the escape there.
    if (process.platform !== 'win32' || e.code !== 'EPERM') throw e;
  }
  const server = bp.createServer(dir);
  const port = await bp.listenWithFallback(server, 0);
  try { await fn(port, dir); } finally { await new Promise((r) => server.close(r)); }
}

test('server: serves the UI, state and whitelisted files on 127.0.0.1 only', async () => {
  await withServer(async (port) => {
    const ui = await get(port, '/');
    assert.equal(ui.status, 200);
    assert.match(ui.body, /<title>Project Blueprint<\/title>/);
    assert.match(ui.headers['content-security-policy'], /connect-src 'self'/);
    const st = await get(port, '/api/state');
    const j = JSON.parse(st.body);
    assert.equal(j.state.name, 'Server');
    assert.equal(j.stages.length, 10);
    assert.ok(j.files.some((f) => f.name === 'showcase/poster.json'));
    assert.ok(!j.files.some((f) => f.name === '.env'), 'dot-files are not listed');
    assert.equal((await get(port, '/api/file?name=01-plan.md')).body, '# Plan\n');
    assert.equal((await get(port, '/api/file?name=showcase/poster.json')).status, 200);
    assert.equal((await get(port, '/api/asset?name=shot.png')).headers['content-type'], 'image/png');
  });
});

test('server: path traversal and non-whitelisted names are rejected', async () => {
  await withServer(async (port) => {
    const bad = [
      '/api/file?name=../secret.md',
      '/api/file?name=..%2Fsecret.md',
      '/api/file?name=%2e%2e%2fsecret.md',
      '/api/file?name=showcase/../../secret.md',
      '/api/file?name=..\\secret.md',
      '/api/file?name=%2Fetc%2Fpasswd',
      '/api/file?name=/etc/passwd',
      '/api/file?name=.env',
      '/api/file?name=link.md',            // symlink pointing outside the project
      '/api/file?name=01-plan.md%00.png',
      '/api/file?name=',
      '/api/file',
      '/api/asset?name=../state.json',
      '/api/asset?name=..%2F..%2Fsecret.md',
      '/api/asset?name=../../secret.md',
      '/api/asset?name=poster.json',       // assets are images only
    ];
    for (const p of bad) {
      const r = await get(port, p);
      assert.equal(r.status, 404, p);
      assert.ok(!r.body.includes('TOP SECRET'), p);
      assert.ok(!r.body.includes('SECRET=1'), p);
    }
  });
});

test('safeResolve: a linked folder pointing outside is refused (junction on Windows, symlink elsewhere)', () => {
  const root = tmp();
  const base = path.join(root, 'base');
  const outside = path.join(root, 'outside');
  fs.mkdirSync(base);
  fs.mkdirSync(outside);
  fs.writeFileSync(path.join(outside, 'secret.md'), 'TOP SECRET');
  fs.writeFileSync(path.join(base, 'ok.md'), 'fine');
  fs.symlinkSync(outside, path.join(base, 'showcase'), 'junction');
  const re = /^(?:showcase\/)?[a-z]+\.md$/;
  assert.equal(fs.readFileSync(path.join(base, 'showcase', 'secret.md'), 'utf8'), 'TOP SECRET', 'the link itself works');
  assert.equal(bp.safeResolve(base, 'showcase/secret.md', re), null);
  assert.equal(bp.safeResolve(base, 'ok.md', re), fs.realpathSync(path.join(base, 'ok.md')));
});

test('server: read-only and protected against other Host headers', async () => {
  await withServer(async (port, dir) => {
    for (const m of ['POST', 'PUT', 'DELETE']) assert.equal((await get(port, '/api/state', { method: m })).status, 405, m);
    assert.equal((await get(port, '/api/state', { host: 'evil.example:' + port })).status, 403);
    assert.equal((await get(port, '/api/state', { host: 'localhost:' + port })).status, 200);
    assert.equal(bp.readState(dir).name, 'Server');
  });
});

test('serve CLI: binds 127.0.0.1, prints the URL, and tries the next port when busy', async () => {
  const dir = tmp();
  bp.cmdInit(dir, 'Port');
  const blocker = net.createServer();
  await new Promise((r) => blocker.listen(0, '127.0.0.1', r));
  const busy = blocker.address().port;
  const child = spawn(process.execPath, [CLI, 'serve', '--port', String(busy), '--dir', dir], { stdio: ['ignore', 'pipe', 'pipe'] });
  try {
    const line = await new Promise((resolve, reject) => {
      let out = '';
      child.stdout.on('data', (d) => { out += d; if (out.includes('\n')) resolve(out.trim()); });
      child.on('exit', (c) => reject(new Error('exited ' + c)));
      setTimeout(() => reject(new Error('timeout')), 5000);
    });
    const m = line.match(/^Blueprint dashboard: http:\/\/127\.0\.0\.1:(\d+)$/);
    assert.ok(m, line);
    assert.notEqual(Number(m[1]), busy);
    assert.equal((await get(Number(m[1]), '/api/state')).status, 200);
  } finally {
    child.kill();
    blocker.close();
  }
});
