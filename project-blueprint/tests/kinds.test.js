// Project kinds, status summary, setup hints and multi-stage skip.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn, spawnSync } = require('child_process');
const bp = require('../scripts/blueprint.js');

const CLI = path.join(__dirname, '..', 'scripts', 'blueprint.js');
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'bp-kind-'));
const run = (dir, ...args) => spawnSync(process.execPath, [CLI, ...args, '--dir', dir], { encoding: 'utf8' });
const titles = (dir) => Object.fromEntries(bp.statePayload(dir).stages.map((s) => [s.id, s.title]));

test('kind: ml and research relabel stages; ids, files and dependencies stay the same', () => {
  const dir = tmp();
  bp.cmdInit(dir, 'Kilns');
  assert.equal(titles(dir)['app-flow'], 'App flow');
  assert.equal(bp.statePayload(dir).kind, null);
  bp.cmdKind(dir, 'ml');
  assert.equal(titles(dir)['app-flow'], 'Pipeline flow');
  assert.equal(titles(dir)['ui-ux'], 'Figures');
  assert.equal(titles(dir).schema, 'Output files');
  assert.equal(bp.statePayload(dir).kind, 'ML / data');
  bp.cmdKind(dir, 'research');
  assert.equal(titles(dir)['app-flow'], 'Analysis flow');
  const core = (list) => list.map(({ id, n, files, deps }) => ({ id, n, files, deps }));
  for (const k of Object.keys(bp.KINDS)) {
    assert.deepEqual(core(bp.stagesFor(k)), core(bp.STAGES), k);
    for (const id of Object.keys(bp.KINDS[k].stages)) assert.ok(bp.STAGE_IDS.includes(id), id);
  }
});

test('kind: projects made before kinds existed are apps and get no reminder', () => {
  const dir = tmp();
  bp.cmdInit(dir, 'Old');
  const file = path.join(dir, '.blueprint', 'state.json');
  const state = JSON.parse(fs.readFileSync(file, 'utf8'));
  delete state.kind;
  fs.writeFileSync(file, JSON.stringify(state));
  assert.deepEqual(bp.statePayload(dir).stages, bp.STAGES);
  const text = bp.statusSummary(bp.readState(dir)).join('\n');
  assert.match(text, /App project/);
  assert.doesNotMatch(text, /kind not set/);
});

test('kind: bad values are rejected, and locked docs must be reopened before a change', () => {
  const dir = tmp();
  assert.throws(() => bp.cmdInit(dir, 'X', 'game'), /app, ml, research/);
  bp.cmdInit(dir, 'X', 'app');
  for (const bad of ['game', 'constructor', undefined, true]) assert.throws(() => bp.cmdKind(dir, bad), /app, ml, research/);
  bp.cmdLock(dir, 'plan');
  bp.cmdKind(dir, 'ml'); // a locked plan does not block it
  bp.cmdLock(dir, 'design');
  bp.cmdLock(dir, 'features');
  assert.throws(() => bp.cmdKind(dir, 'app'), /unlock design/);
  assert.equal(bp.readState(dir).kind, 'ml');
  bp.cmdKind(dir, 'ml'); // same kind is fine
  bp.cmdUnlock(dir, 'design', 'it is an app after all');
  bp.cmdKind(dir, 'app');
  assert.equal(bp.readState(dir).kind, 'app');
});

test('skip: several stages in one step, and nothing changes if one name is wrong', () => {
  const dir = tmp();
  bp.cmdInit(dir, 'Skip');
  assert.throws(() => bp.cmdSkip(dir, ['schema', 'nope']), /Unknown stage "nope"/);
  assert.equal(bp.readState(dir).stages.schema.status, 'todo');
  const r = run(dir, 'skip', 'app-flow', 'ui-ux', 'schema', '--reason', 'analysis only');
  assert.equal(r.status, 0, r.stderr);
  const st = bp.readState(dir);
  for (const id of ['app-flow', 'ui-ux', 'schema']) assert.equal(st.stages[id].status, 'skipped', id);
  assert.equal(st.history.at(-1).reason, 'analysis only');
  assert.notEqual(run(dir, 'skip').status, 0);
});

test('status: readable summary by default, raw state with --json', () => {
  const dir = tmp();
  bp.cmdInit(dir, 'Kilns', 'ml');
  bp.cmdLock(dir, 'plan');
  bp.cmdLock(dir, 'design');
  bp.cmdUnlock(dir, 'plan', 'new goal');
  const out = run(dir, 'status').stdout;
  assert.match(out, /^Kilns \(ML \/ data project\)$/m);
  assert.match(out, /^Current: 1\. Plan \[plan\], draft$/m);
  assert.match(out, /^Stale \(1\): design \(plan changed\)$/m);
  assert.match(out, /^Profile incomplete: level, hours, goal$/m);
  assert.match(out, /^Dashboard not running: run serve$/m);
  assert.deepEqual(JSON.parse(run(dir, 'status', '--json').stdout), bp.readState(dir));
});

test('start: names the missing profile answers until they are filled in', () => {
  const dir = tmp();
  bp.cmdInit(dir, 'Gaps');
  const first = run(dir, 'start', 'plan').stdout;
  assert.match(first, /Profile incomplete: level, hours, goal/);
  assert.match(first, /Project kind not set/);
  bp.cmdProfile(dir, 'level', 'first project');
  bp.cmdProfile(dir, 'hours', 'own pace');
  assert.match(run(dir, 'start', 'plan').stdout, /Profile incomplete: goal$/m);
  bp.cmdProfile(dir, 'goal', 'research or internship application');
  bp.cmdKind(dir, 'ml');
  assert.equal(run(dir, 'start', 'plan').stdout, 'Started plan (draft, current).\n');
  assert.match(run(dir, 'status').stdout, /Profile: .*hours = own pace/);
});

test('status: finds this project\'s dashboard on any port, not another project\'s', async () => {
  const dir = tmp();
  const other = tmp();
  bp.cmdInit(dir, 'Served');
  bp.cmdInit(other, 'Other');
  const child = spawn(process.execPath, [CLI, 'serve', '--port', '0', '--dir', dir], { stdio: ['ignore', 'pipe', 'inherit'] });
  const gone = new Promise((r) => child.on('exit', r));
  try {
    const line = await new Promise((resolve, reject) => {
      let out = '';
      child.stdout.on('data', (d) => { out += d; if (out.includes('\n')) resolve(out.trim()); });
      child.on('exit', (c) => reject(new Error('exited ' + c)));
    });
    const url = line.replace('Blueprint dashboard: ', '');
    assert.ok(run(dir, 'status').stdout.includes(`Dashboard: ${url}\n`));
    assert.match(run(other, 'status').stdout, /Dashboard not running/);
  } finally { child.kill(); await gone; }
  assert.match(run(dir, 'status').stdout, /Dashboard not running/);
});
