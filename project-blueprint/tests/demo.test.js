'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const bp = require('../scripts/blueprint.js');
const { buildDemo } = require('../scripts/build-demo.js');

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'bp-demo-'));

test('demo export: page, state and listed files are written, nothing else', () => {
  const dir = tmp();
  const out = path.join(tmp(), 'site');
  bp.cmdInit(dir, 'Demo');
  const b = path.join(dir, '.blueprint');
  fs.writeFileSync(path.join(b, '01-plan.md'), '# Plan\n');
  fs.writeFileSync(path.join(b, 'showcase', 'shot.png'), Buffer.from([137, 80, 78, 71]));
  fs.writeFileSync(path.join(b, '.env'), 'SECRET=1');
  fs.writeFileSync(path.join(b, 'notes.txt'), 'not whitelisted');
  buildDemo(dir, out);

  const data = JSON.parse(fs.readFileSync(path.join(out, 'demo', 'state.json'), 'utf8'));
  assert.equal(data.state.name, 'Demo');
  assert.equal(data.stages.length, 10);
  for (const f of data.files) assert.ok(fs.existsSync(path.join(out, 'demo', 'files', f.name)), f.name);
  assert.ok(data.files.some((f) => f.name === 'showcase/shot.png'));
  assert.equal(fs.readFileSync(path.join(out, 'demo', 'files', '01-plan.md'), 'utf8'), '# Plan\n');
  assert.ok(fs.existsSync(path.join(out, 'index.html')));
  assert.ok(!fs.existsSync(path.join(out, 'demo', 'files', '.env')));
  assert.ok(!fs.existsSync(path.join(out, 'demo', 'files', 'notes.txt')));
});

test('demo export: refuses a folder with no blueprint and a non-empty output folder', () => {
  const dir = tmp();
  assert.throws(() => buildDemo(dir, path.join(dir, 'site')), /No \.blueprint/);
  bp.cmdInit(dir, 'Demo');
  assert.throws(() => buildDemo(dir, dir), /not empty/);
});
