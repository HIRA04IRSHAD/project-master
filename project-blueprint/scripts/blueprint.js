#!/usr/bin/env node
/*
 * project-blueprint CLI + localhost dashboard server.
 * Zero npm dependencies: Node.js built-in modules only (Node 18+).
 *
 *   node blueprint.js init "<name>"            [--dir <projectDir>]
 *   node blueprint.js status [--json]
 *   node blueprint.js kind <app|ml|research>
 *   node blueprint.js start <stage>
 *   node blueprint.js lock <stage>
 *   node blueprint.js skip <stage> [<stage> ...]
 *   node blueprint.js unlock <stage> --reason "<why>"
 *   node blueprint.js profile <level|hours|goal> "<value>"
 *   node blueprint.js slides [--json]
 *   node blueprint.js serve [--port 4321]
 */
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const crypto = require('crypto');
const { slidePlan } = require('./slides.js');

const VERSION = '1.1.0';
const BP_DIR = '.blueprint';
const STATUSES = ['todo', 'draft', 'locked', 'stale', 'skipped'];
const PROFILE_KEYS = ['level', 'hours', 'goal'];

const STAGES = [
  { id: 'plan', n: 1, title: 'Plan', icon: '🧭', files: ['01-plan.md'], deps: [],
    why: 'A one-page plan stops you building the wrong thing, because you agree on the problem and who it is for before writing any code.' },
  { id: 'design', n: 2, title: 'Design', icon: '🛠️', files: ['02-design.md'], deps: ['plan'],
    why: 'Choosing the approach and tools now, sized to your time and skills, saves you from rewriting everything halfway through.' },
  { id: 'features', n: 3, title: 'Features', icon: '🎯', files: ['03-features.md'], deps: ['plan', 'design'],
    why: 'A short, fixed v1 list is the single biggest reason projects get finished instead of abandoned.' },
  { id: 'prd', n: 4, title: 'PRD', full: 'Product Requirements Document', icon: '📋', files: ['04-prd.md'], deps: ['plan', 'features'],
    why: 'The PRD turns each v1 feature into clear "done" rules, so you know exactly when a feature is finished.' },
  { id: 'trd', n: 5, title: 'TRD', full: 'Technical Requirements Document', icon: '⚙️', files: ['05-trd.md'], deps: ['prd', 'design'],
    why: 'The TRD is the map for the code (folders, routes, libraries, secrets), so you and the AI build in the same direction.' },
  { id: 'app-flow', n: 6, title: 'App flow', icon: '🔀', files: ['06-app-flow.md'], deps: ['prd', 'features'],
    why: 'Mapping every screen and how users move between them catches missing pages before they become bugs.' },
  { id: 'ui-ux', n: 7, title: 'UI/UX', icon: '🎨', files: ['07-ui-ux.md'], deps: ['app-flow', 'design'],
    why: 'Deciding the look once (colors, font, components) makes every screen consistent and saves endless fiddling.' },
  { id: 'schema', n: 8, title: 'Schema', icon: '🗄️', files: ['08-schema.md'], deps: ['trd', 'features'],
    why: 'The schema decides how your data is stored, and fixing it later means migrating real data, so it is worth getting right now.' },
  { id: 'build', n: 9, title: 'Build', icon: '🧱', files: ['tasks.md', 'build-log.md'], deps: ['trd', 'app-flow', 'ui-ux', 'schema'],
    why: 'Small tasks with clear "done when" lines turn a big project into an hour-at-a-time checklist, and the build log becomes your proof later.' },
  { id: 'showcase', n: 10, title: 'Showcase', icon: '🏆', files: ['showcase/poster.json', 'showcase/linkedin-post.md'], deps: ['build'],
    why: 'Being able to show and explain what you built, honestly and with proof, is what turns a project into an opportunity.' },
];

// The kind of project decides what some stages are about. Ids, files and
// dependencies stay the same, so every command works for every kind.
const KINDS = {
  app: { label: 'App', stages: {} },
  ml: {
    label: 'ML / data',
    stages: {
      design: { why: 'Choosing the data, model, compute and evaluation now, sized to your time and skills, saves you from redoing experiments halfway through.' },
      trd: { why: 'The TRD is the map for the code (folders, scripts, libraries, settings), so anyone can re-run your results from the same steps.' },
      'app-flow': { title: 'Pipeline flow', why: 'Mapping every step from raw data to results catches missing steps and data leaks before they waste a training run.' },
      'ui-ux': { title: 'Figures', why: 'Deciding the look of figures and maps once (colors, labels, scales) makes your results easy to read and compare.' },
      schema: { title: 'Output files', why: 'Fixing the columns of every output file now means each step can read the last one, and your numbers can be checked later.' },
    },
  },
  research: {
    label: 'Research analysis',
    stages: {
      design: { why: 'Choosing the question, data and method before you see the results keeps the analysis focused and honest.' },
      trd: { why: 'The TRD is the map for the code (folders, scripts, libraries, settings), so anyone can re-run your results from the same steps.' },
      'app-flow': { title: 'Analysis flow', why: 'Mapping every step from raw data to findings catches missing steps before they become wrong conclusions.' },
      'ui-ux': { title: 'Figures', why: 'Deciding the look of figures and tables once (colors, labels, scales) makes your findings easy to read and compare.' },
      schema: { title: 'Output files', why: 'Fixing the columns of every output file now means each step can read the last one, and your numbers can be checked later.' },
    },
  },
};
/** Projects made before kinds existed have none and are treated as apps. */
const kindOf = (state) => (state && Object.hasOwn(KINDS, state.kind || '') ? state.kind : 'app');
const stagesFor = (kind) => STAGES.map((s) => ({ ...s, ...KINDS[kind].stages[s.id] }));
const STAGE_IDS = STAGES.map((s) => s.id);
const stageById = (id) => STAGES.find((s) => s.id === id);

// ---------------------------------------------------------------- helpers

class CliError extends Error {}

function parseArgs(argv) {
  const out = { _: [], flags: {} };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const eq = a.indexOf('=');
      if (eq > -1) { out.flags[a.slice(2, eq)] = a.slice(eq + 1); continue; }
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next !== undefined && !next.startsWith('--')) { out.flags[key] = next; i++; }
      else out.flags[key] = true;
    } else out._.push(a);
  }
  return out;
}

function today() { return new Date().toISOString().slice(0, 10); }
function now() { return new Date().toISOString(); }

function bpPath(dir, ...parts) { return path.join(path.resolve(dir), BP_DIR, ...parts); }

function validateStage(id) {
  if (!id || !STAGE_IDS.includes(id)) {
    throw new CliError(`Unknown stage "${id || ''}". Valid stages: ${STAGE_IDS.join(', ')}`);
  }
  return id;
}

/** Write a file atomically: temp file in the same folder, then rename over the target. */
function writeFileAtomic(file, data) {
  const dir = path.dirname(file);
  fs.mkdirSync(dir, { recursive: true });
  const tmp = path.join(dir, `.${path.basename(file)}.${process.pid}.${Date.now()}.tmp`);
  const fd = fs.openSync(tmp, 'w');
  try {
    fs.writeSync(fd, data);
    fs.fsyncSync(fd);
  } finally {
    fs.closeSync(fd);
  }
  fs.renameSync(tmp, file);
}

function readState(dir) {
  const file = bpPath(dir, 'state.json');
  if (!fs.existsSync(file)) {
    throw new CliError(`No ${BP_DIR}/state.json in ${path.resolve(dir)}. Run: blueprint.js init "<name>"`);
  }
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    throw new CliError(`state.json is not valid JSON: ${e.message}`);
  }
}

function writeState(dir, state) {
  state.updatedAt = now();
  writeFileAtomic(bpPath(dir, 'state.json'), JSON.stringify(state, null, 2) + '\n');
  return state;
}

function freshState(name) {
  const stages = {};
  for (const s of STAGES) stages[s.id] = { status: 'todo' };
  return {
    version: VERSION,
    name,
    createdAt: now(),
    updatedAt: now(),
    current: 'plan',
    kind: null,
    profile: { level: null, hours: null, goal: null },
    stages,
    history: [],
  };
}

/** All stages that depend on `id`, directly or transitively, in stage order. */
function dependentsOf(id) {
  const found = new Set();
  const queue = [id];
  while (queue.length) {
    const cur = queue.shift();
    for (const s of STAGES) {
      if (s.deps.includes(cur) && !found.has(s.id)) { found.add(s.id); queue.push(s.id); }
    }
  }
  return STAGE_IDS.filter((x) => found.has(x));
}

function ensureStageEntries(state) {
  state.stages = state.stages || {};
  for (const s of STAGES) if (!state.stages[s.id]) state.stages[s.id] = { status: 'todo' };
  state.history = state.history || [];
  state.profile = state.profile || { level: null, hours: null, goal: null };
}

function nextCurrent(state) {
  const order = ['stale', 'draft', 'todo'];
  for (const want of order) {
    const hit = STAGE_IDS.find((id) => state.stages[id].status === want);
    if (hit) return hit;
  }
  return state.current || null;
}

// --------------------------------------------------------------- commands

function validateKind(kind) {
  if (typeof kind !== 'string' || !Object.hasOwn(KINDS, kind)) {
    throw new CliError(`Project kind must be one of: ${Object.keys(KINDS).join(', ')}`);
  }
  return kind;
}

function cmdInit(dir, name, kind) {
  if (!name || typeof name !== 'string') throw new CliError('Usage: blueprint.js init "<project name>"');
  if (kind !== undefined) validateKind(kind);
  const file = bpPath(dir, 'state.json');
  if (fs.existsSync(file)) throw new CliError(`${BP_DIR}/state.json already exists in ${path.resolve(dir)}.`);
  fs.mkdirSync(bpPath(dir, 'showcase'), { recursive: true });
  const state = freshState(name.trim());
  if (kind) state.kind = kind;
  state.history.push({ at: now(), action: 'init', stage: null, reason: null });
  writeState(dir, state);
  const decisions = bpPath(dir, 'decisions.md');
  if (!fs.existsSync(decisions)) {
    writeFileAtomic(decisions, `# Decisions: ${state.name}\n\nEvery important choice and every change of approach is logged here. Old approaches are never deleted.\n`);
  }
  const log = bpPath(dir, 'build-log.md');
  if (!fs.existsSync(log)) {
    writeFileAtomic(log, `# Build log: ${state.name}\n\n<!-- - YYYY-MM-DD · <feature/task> · <what was actually built> · evidence: <file / commit / screenshot> -->\n<!-- - YYYY-MM-DD · PROBLEM · <problem> → <fix> -->\n`);
  }
  return state;
}

function cmdStart(dir, id) {
  validateStage(id);
  const state = readState(dir);
  ensureStageEntries(state);
  const st = state.stages[id];
  if (st.status === 'locked') {
    throw new CliError(`Stage "${id}" is locked. To change it, run: blueprint.js unlock ${id} --reason "<why>"`);
  }
  const prev = st.status;
  st.status = 'draft';
  st.startedAt = st.startedAt || now();
  st.updatedAt = now();
  state.current = id;
  state.history.push({ at: now(), action: 'start', stage: id, from: prev, reason: null });
  return writeState(dir, state);
}

function cmdLock(dir, id) {
  validateStage(id);
  const state = readState(dir);
  ensureStageEntries(state);
  const st = state.stages[id];
  const warnings = [];
  for (const d of stageById(id).deps) {
    const ds = state.stages[d].status;
    if (ds !== 'locked' && ds !== 'skipped') warnings.push(`dependency "${d}" is ${ds}`);
  }
  const prev = st.status;
  st.status = 'locked';
  st.lockedAt = now();
  delete st.staleSince;
  delete st.staleBecause;
  st.updatedAt = now();
  state.history.push({ at: now(), action: 'lock', stage: id, from: prev, reason: null });
  state.current = nextCurrent(state);
  writeState(dir, state);
  return { state, warnings };
}

/** Skip one stage id or a list of them. Nothing is changed if any id is wrong. */
function cmdSkip(dir, ids, reason) {
  const list = [...new Set(Array.isArray(ids) ? ids : [ids])];
  if (!list.length) validateStage();
  list.forEach(validateStage);
  const state = readState(dir);
  ensureStageEntries(state);
  for (const id of list) {
    const st = state.stages[id];
    const prev = st.status;
    st.status = 'skipped';
    st.updatedAt = now();
    state.history.push({ at: now(), action: 'skip', stage: id, from: prev, reason: reason || null });
  }
  state.current = nextCurrent(state);
  return writeState(dir, state);
}

function cmdUnlock(dir, id, reason) {
  validateStage(id);
  if (!reason || reason === true || !String(reason).trim()) {
    throw new CliError(`Usage: blueprint.js unlock ${id} --reason "<why you are changing it>"`);
  }
  const state = readState(dir);
  ensureStageEntries(state);
  const st = state.stages[id];
  if (st.status !== 'locked' && st.status !== 'stale') {
    throw new CliError(`Stage "${id}" is ${st.status}, not locked. Only locked (or stale) stages can be unlocked.`);
  }
  const prev = st.status;
  st.status = 'draft';
  st.unlockedAt = now();
  st.updatedAt = now();
  const staled = [];
  for (const dep of dependentsOf(id)) {
    const ds = state.stages[dep];
    if (ds.status === 'locked') {
      ds.status = 'stale';
      ds.staleSince = now();
      ds.staleBecause = id;
      ds.updatedAt = now();
      staled.push(dep);
    }
  }
  state.current = id;
  state.history.push({ at: now(), action: 'unlock', stage: id, from: prev, reason: String(reason).trim(), staled });
  writeState(dir, state);
  return { state, staled };
}

function cmdProfile(dir, key, value) {
  if (!PROFILE_KEYS.includes(key)) throw new CliError(`Profile key must be one of: ${PROFILE_KEYS.join(', ')}`);
  if (value === undefined || value === true) throw new CliError(`Usage: blueprint.js profile ${key} "<value>"`);
  const state = readState(dir);
  ensureStageEntries(state);
  state.profile[key] = String(value);
  state.history.push({ at: now(), action: 'profile', stage: null, reason: `${key} = ${value}` });
  return writeState(dir, state);
}

function cmdKind(dir, kind) {
  validateKind(kind);
  const state = readState(dir);
  ensureStageEntries(state);
  if (kind !== kindOf(state)) {
    // These docs were written for the old kind, so they must be reopened first.
    const locked = STAGE_IDS.find((id) => id !== 'plan' && state.stages[id].status === 'locked');
    if (locked) {
      throw new CliError(`Stage "${locked}" is locked and was written for ${KINDS[kindOf(state)].label} projects. First run: blueprint.js unlock ${locked} --reason "<why>"`);
    }
  }
  state.kind = kind;
  state.history.push({ at: now(), action: 'kind', stage: null, reason: `kind = ${kind}` });
  return writeState(dir, state);
}

function profileGaps(state) {
  const p = state.profile || {};
  return PROFILE_KEYS.filter((k) => !String(p[k] == null ? '' : p[k]).trim());
}

/** Short reminders about anything the mentor should still ask. */
function setupHints(state) {
  const out = [];
  const gaps = profileGaps(state);
  if (gaps.length) out.push(`Profile incomplete: ${gaps.join(', ')}`);
  if (state.kind === null) out.push(`Project kind not set: run kind <${Object.keys(KINDS).join('|')}>`);
  return out;
}

/** Human-readable summary for `status`. */
function statusSummary(state) {
  ensureStageEntries(state);
  const stages = stagesFor(kindOf(state));
  const withStatus = (s) => stages.filter((x) => state.stages[x.id].status === s);
  const out = [`${state.name} (${KINDS[kindOf(state)].label} project)`];
  const cur = stages.find((s) => s.id === state.current);
  if (cur) out.push(`Current: ${cur.n}. ${cur.title} [${cur.id}], ${state.stages[cur.id].status}`);
  for (const s of ['locked', 'stale', 'draft', 'todo', 'skipped']) {
    const hit = withStatus(s);
    if (!hit.length) continue;
    const names = hit.map(({ id }) => {
      const because = s === 'stale' && state.stages[id].staleBecause;
      return because ? `${id} (${because} changed)` : id;
    });
    out.push(`${s[0].toUpperCase()}${s.slice(1)} (${hit.length}): ${names.join(', ')}`);
  }
  if (!profileGaps(state).length) out.push(`Profile: ${PROFILE_KEYS.map((k) => `${k} = ${state.profile[k]}`).join('; ')}`);
  return [...out, ...setupHints(state)];
}

// ------------------------------------------------------------------ server

const DEFAULT_PORT = 4321;

/** Temp file (outside the project) remembering which port `serve` last used for a folder. */
function portFile(dir) {
  let real = path.resolve(dir);
  try { real = fs.realpathSync.native(real); } catch { /* keep the resolved path */ }
  return path.join(os.tmpdir(), `project-blueprint-${crypto.createHash('sha256').update(real).digest('hex').slice(0, 16)}.port`);
}

/** URL of the dashboard serving this project, or null. Asks the port, so an old temp file does no harm. */
async function findDashboard(dir, state) {
  const ports = new Set([DEFAULT_PORT]);
  try { ports.add(parseInt(fs.readFileSync(portFile(dir), 'utf8'), 10)); } catch { /* never served */ }
  const probe = (port) => new Promise((resolve) => {
    if (!(port > 0 && port < 65536)) return resolve(null);
    const req = http.get({ host: '127.0.0.1', port, path: '/api/state', agent: false }, (res) => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (c) => { body += c; if (body.length > 5e6) req.destroy(); });
      res.on('error', () => resolve(null));
      res.on('end', () => {
        try {
          const d = JSON.parse(body);
          const same = d.projectDir === path.basename(path.resolve(dir)) && d.state.createdAt === state.createdAt;
          resolve(same ? `http://127.0.0.1:${port}` : null);
        } catch { resolve(null); }
      });
    });
    const timer = setTimeout(() => req.destroy(), 1000);
    req.on('error', () => resolve(null));
    req.on('close', () => { clearTimeout(timer); resolve(null); });
  });
  return (await Promise.all([...ports].map(probe))).find(Boolean) || null;
}

const TEXT_FILE_RE = /^(?:showcase\/)?[A-Za-z0-9][A-Za-z0-9._-]{0,80}\.(?:md|json)$/;
const ASSET_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,80}\.(?:png|jpe?g|webp|gif)$/i;
const MIME = {
  '.md': 'text/markdown; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.gif': 'image/gif',
};

/**
 * Resolve a user-supplied name to a real file strictly inside `base`.
 * Returns null for anything that fails the whitelist, escapes the folder
 * (../, absolute paths, encoded tricks, symlinks) or does not exist.
 */
function safeResolve(base, name, re) {
  if (typeof name !== 'string' || !name || name.length > 120) return null;
  if (name.includes('\0') || name.includes('\\') || name.includes('..')) return null;
  if (path.isAbsolute(name) || !re.test(name)) return null;
  const baseReal = (() => { try { return fs.realpathSync(base); } catch { return null; } })();
  if (!baseReal) return null;
  const candidate = path.resolve(baseReal, name);
  if (!candidate.startsWith(baseReal + path.sep)) return null;
  let real;
  try { real = fs.realpathSync(candidate); } catch { return null; }
  if (!real.startsWith(baseReal + path.sep)) return null;
  try { if (!fs.statSync(real).isFile()) return null; } catch { return null; }
  return real;
}

function listBlueprintFiles(bp) {
  const out = [];
  const walk = (rel) => {
    let entries = [];
    try { entries = fs.readdirSync(path.join(bp, rel), { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      if (e.name.startsWith('.')) continue;
      const r = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) { if (!rel && e.name === 'showcase') walk(r); continue; }
      if (!e.isFile()) continue;
      try {
        const st = fs.statSync(path.join(bp, r));
        out.push({ name: r, mtime: st.mtimeMs, size: st.size });
      } catch { /* vanished */ }
    }
  };
  walk('');
  return out.sort((a, b) => a.name.localeCompare(b.name));
}

/** The post pictures this project can have, made only from its own .blueprint files. */
function projectSlides(projectDir, state) {
  const bp = path.join(path.resolve(projectDir), BP_DIR);
  const read = (name) => {
    const real = safeResolve(bp, name, TEXT_FILE_RE);
    if (!real) return null;
    try { return fs.readFileSync(real, 'utf8'); } catch { return null; }
  };
  return slidePlan({ state, stages: stagesFor(kindOf(state)), read });
}

/** What the dashboard needs to draw a project: state, stage list, file list and post pictures. */
function statePayload(projectDir) {
  const dir = path.resolve(projectDir);
  const bp = path.join(dir, BP_DIR);
  let state = null; let error = null;
  try { state = JSON.parse(fs.readFileSync(path.join(bp, 'state.json'), 'utf8')); }
  catch (e) { error = fs.existsSync(path.join(bp, 'state.json')) ? 'state.json is not valid JSON' : 'No .blueprint/state.json yet. Run: blueprint.js init "<name>"'; }
  return {
    projectDir: path.basename(dir),
    state, error,
    kind: state && state.kind ? KINDS[kindOf(state)].label : null,
    stages: stagesFor(kindOf(state)),
    files: listBlueprintFiles(bp),
    slides: state ? projectSlides(dir, state) : { slides: [], skipped: [] },
    serverTime: Date.now(),
  };
}

function createServer(projectDir, opts = {}) {
  const dir = path.resolve(projectDir);
  const bp = path.join(dir, BP_DIR);
  const uiFile = opts.uiFile || path.join(__dirname, '..', 'ui', 'index.html');
  let boundPort = null;

  const send = (res, code, body, type, extra = {}) => {
    res.writeHead(code, {
      'Content-Type': type || 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'X-Frame-Options': 'DENY',
      ...extra,
    });
    res.end(body);
  };
  const json = (res, code, obj) => send(res, code, JSON.stringify(obj), 'application/json; charset=utf-8');

  const server = http.createServer((req, res) => {
    // Only local, read-only access. The Host check blocks DNS-rebinding pages.
    const host = String(req.headers.host || '').toLowerCase();
    const okHosts = boundPort ? [`127.0.0.1:${boundPort}`, `localhost:${boundPort}`] : [];
    if (!okHosts.includes(host)) return send(res, 403, 'Forbidden host');
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Read-only dashboard', null, { Allow: 'GET, HEAD' });

    let url;
    try { url = new URL(req.url, `http://${host}`); } catch { return send(res, 400, 'Bad request'); }

    if (url.pathname === '/' || url.pathname === '/index.html') {
      let html;
      try { html = fs.readFileSync(uiFile); } catch { return send(res, 500, 'ui/index.html not found'); }
      return send(res, 200, html, 'text/html; charset=utf-8', {
        'Content-Security-Policy': "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
      });
    }

    if (url.pathname === '/api/state') {
      return json(res, 200, statePayload(dir));
    }

    if (url.pathname === '/api/file') {
      const name = url.searchParams.get('name');
      const real = safeResolve(bp, name, TEXT_FILE_RE);
      if (!real) return json(res, 404, { error: 'File not found or not allowed' });
      return send(res, 200, fs.readFileSync(real), MIME[path.extname(real).toLowerCase()] || 'text/plain; charset=utf-8');
    }

    if (url.pathname === '/api/asset') {
      const name = url.searchParams.get('name');
      const real = safeResolve(path.join(bp, 'showcase'), name, ASSET_RE);
      if (!real) return json(res, 404, { error: 'Asset not found or not allowed' });
      return send(res, 200, fs.readFileSync(real), MIME[path.extname(real).toLowerCase()] || 'application/octet-stream');
    }

    if (url.pathname === '/favicon.ico') return send(res, 204, '');
    return json(res, 404, { error: 'Not found' });
  });

  server.setBoundPort = (p) => { boundPort = p; };
  return server;
}

function listenWithFallback(server, port, tries = 20) {
  return new Promise((resolve, reject) => {
    let attempt = 0;
    const tryPort = (p) => {
      const onError = (err) => {
        server.removeListener('listening', onListening);
        if (err.code === 'EADDRINUSE' && attempt < tries) { attempt++; tryPort(p + 1); }
        else reject(err);
      };
      const onListening = () => {
        server.removeListener('error', onError);
        const actual = server.address().port;
        server.setBoundPort(actual);
        resolve(actual);
      };
      server.once('error', onError);
      server.once('listening', onListening);
      server.listen(p, '127.0.0.1');
    };
    tryPort(port);
  });
}

async function cmdServe(dir, port) {
  const p = port === undefined || port === true ? DEFAULT_PORT : parseInt(port, 10);
  if (!Number.isInteger(p) || p < 0 || p > 65535) throw new CliError('--port must be a number between 0 and 65535');
  if (!fs.existsSync(bpPath(dir, 'state.json'))) {
    process.stderr.write(`Note: no ${BP_DIR}/state.json yet in ${path.resolve(dir)}; the dashboard will wait for "init".\n`);
  }
  const server = createServer(dir);
  const actual = await listenWithFallback(server, p);
  try { fs.writeFileSync(portFile(dir), String(actual)); } catch { /* only a hint for status */ }
  process.stdout.write(`Blueprint dashboard: http://127.0.0.1:${actual}\n`);
  const stop = () => server.close(() => process.exit(0));
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
  return server;
}

// -------------------------------------------------------------------- main

function usage() {
  return `project-blueprint ${VERSION}

Usage: node blueprint.js <command> [args] [--dir <projectDir>]

  init "<name>" [--kind <k>]   create .blueprint/ (state.json, decisions.md, build-log.md, showcase/)
  status [--json]              short summary; --json prints the raw state
  kind <app|ml|research>       what kind of project this is (changes some stages)
  start <stage>                mark stage draft + current
  lock <stage>                 mark stage locked
  skip <stage> [<stage> ...]   mark one or more stages skipped
  unlock <stage> --reason ".." back to draft; locked dependents become stale
  profile <level|hours|goal> "<value>"
  slides [--json]              which post pictures the showcase can make, and why any are left out
  serve [--port 4321]          dashboard on 127.0.0.1 (read-only)

Stages: ${STAGE_IDS.join(', ')}
`;
}

async function main(argv) {
  const args = parseArgs(argv);
  const [cmd, a1, a2] = args._;
  const dir = typeof args.flags.dir === 'string' ? args.flags.dir : process.cwd();
  const print = (obj) => process.stdout.write(JSON.stringify(obj, null, 2) + '\n');

  switch (cmd) {
    case 'init': { const s = cmdInit(dir, a1, args.flags.kind); process.stdout.write(`Created ${path.join(path.resolve(dir), BP_DIR)} for "${s.name}".\n`); break; }
    case 'status': {
      const state = readState(dir);
      if (args.flags.json) { print(state); break; }
      const url = await findDashboard(dir, state);
      const lines = [...statusSummary(state), url ? `Dashboard: ${url}` : 'Dashboard not running: run serve'];
      process.stdout.write(lines.join('\n') + '\n');
      break;
    }
    case 'kind': { const s = cmdKind(dir, a1); process.stdout.write(`Project kind = ${a1} (${KINDS[s.kind].label}).\n`); break; }
    case 'start': {
      const state = cmdStart(dir, a1);
      process.stdout.write([`Started ${a1} (draft, current).`, ...setupHints(state)].join('\n') + '\n');
      break;
    }
    case 'lock': {
      const { warnings } = cmdLock(dir, a1);
      process.stdout.write(`Locked ${a1}.\n`);
      for (const w of warnings) process.stderr.write(`Warning: ${w}.\n`);
      break;
    }
    case 'skip': {
      const ids = args._.slice(1);
      cmdSkip(dir, ids, typeof args.flags.reason === 'string' ? args.flags.reason : null);
      process.stdout.write(`Skipped ${ids.join(', ')}.\n`);
      break;
    }
    case 'unlock': {
      const { staled } = cmdUnlock(dir, a1, args.flags.reason);
      process.stdout.write(`Unlocked ${a1} (now draft).\n`);
      process.stdout.write(staled.length ? `Marked stale: ${staled.join(', ')}\n` : 'No locked stages depended on it.\n');
      break;
    }
    case 'profile': { cmdProfile(dir, a1, a2); process.stdout.write(`Profile ${a1} = ${a2}\n`); break; }
    case 'slides': {
      const plan = projectSlides(dir, readState(dir));
      if (args.flags.json) { print(plan); break; }
      const lines = ['Post pictures (1 is the poster):'];
      for (const sl of plan.slides) lines.push(`  ${sl.n}. ${sl.title}`, ...sl.sources.map((x) => `       ${x}`));
      if (plan.skipped.length) lines.push('Left out:', ...plan.skipped.map((k) => `  - ${k.title} ${k.reason}`));
      process.stdout.write(lines.join('\n') + '\n');
      break;
    }
    case 'serve': await cmdServe(dir, args.flags.port); break;
    case undefined: case 'help': case '--help': case '-h': process.stdout.write(usage()); break;
    default: throw new CliError(`Unknown command "${cmd}".\n\n${usage()}`);
  }
}

if (require.main === module) {
  main(process.argv.slice(2)).catch((e) => {
    process.stderr.write((e instanceof CliError ? e.message : (e && e.stack) || String(e)) + '\n');
    process.exit(1);
  });
}

module.exports = {
  STAGES, STAGE_IDS, STATUSES, KINDS, stagesFor, statusSummary, findDashboard, dependentsOf, safeResolve, statePayload, projectSlides, createServer, listenWithFallback,
  BP_DIR, TEXT_FILE_RE, ASSET_RE,
  cmdInit, cmdStart, cmdLock, cmdSkip, cmdUnlock, cmdProfile, cmdKind, readState, writeFileAtomic, CliError,
};
