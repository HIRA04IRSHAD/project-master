// Post pictures: which slides a project gets, and that each one uses only the project's own facts.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const bp = require('../scripts/blueprint.js');
const { slidePlan, parseDecisions, parseLog } = require('../scripts/slides.js');
const { buildDemo } = require('../scripts/build-demo.js');

const CLI = path.join(__dirname, '..', 'scripts', 'blueprint.js');
const SAMPLE = path.join(__dirname, '..', '..', 'sample-project');
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'bp-slides-'));
const write = (dir, name, text) => fs.writeFileSync(path.join(dir, '.blueprint', name), text);
const ids = (plan) => plan.slides.map((s) => s.id);
const byId = (plan, id) => plan.slides.find((s) => s.id === id);

test('slides: the sample project gets six pictures, numbered after the poster, each with its sources', () => {
  const plan = bp.projectSlides(SAMPLE, bp.readState(SAMPLE));
  assert.deepEqual(ids(plan), ['results', 'journey', 'changes', 'problems', 'progress', 'learned']);
  assert.deepEqual(plan.slides.map((s) => s.n), [2, 3, 4, 5, 6, 7]);
  assert.deepEqual(plan.skipped, []);
  for (const s of plan.slides) assert.ok(s.sources.length, `${s.id} lists its sources`);

  assert.equal(byId(plan, 'results').results[0].value, '1 tap');
  const journey = byId(plan, 'journey');
  assert.equal(journey.stages.length, 10);
  assert.equal(journey.stages.find((s) => s.id === 'ui-ux').status, 'stale');
  assert.equal(journey.stages.find((s) => s.id === 'prd').full, 'Product Requirements Document');

  const changes = byId(plan, 'changes');
  assert.deepEqual(changes.changes.map((c) => [c.id, c.old, c.new]), [['D-2', 'Separate Rate screen', 'Inline stars on each dish']]);
  assert.deepEqual(changes.flagged, [{ stage: 'App flow', staled: ['UI/UX'] }]);

  assert.deepEqual(byId(plan, 'problems').problems.map((p) => p.date), ['2026-11-19', '2026-11-27']);
  const progress = byId(plan, 'progress');
  assert.deepEqual(progress.bars.map((b) => [b.done, b.total]), [[7, 8], [13, 15]]);
  assert.deepEqual(progress.counts.map((c) => c.value), [2, 2]);
  assert.deepEqual(byId(plan, 'learned').nextUp, ['Comments on a dish', 'Menu upload by photo']);
});

test('slides: a new project gets no pictures, and each one says why it was left out', () => {
  const dir = tmp();
  bp.cmdInit(dir, 'Empty');
  const plan = bp.projectSlides(dir, bp.readState(dir));
  assert.deepEqual(plan.slides, []);
  assert.deepEqual(plan.skipped.map((k) => k.id), ['results', 'journey', 'changes', 'problems', 'progress', 'learned']);
  for (const k of plan.skipped) assert.ok(k.reason.length > 10, k.id);
});

test('slides: facts without evidence, problems without a fix and first-time choices are left off', () => {
  const dir = tmp();
  bp.cmdInit(dir, 'Thin');
  write(dir, 'decisions.md', '# Decisions\n\n## D-1 · Stack: Flask\n- Why: I know Python\n');
  write(dir, 'build-log.md', '# Build log\n\n- 2026-01-02 · PROBLEM · login broke\n- 2026-01-03 · Setup · repo made · evidence: commit 1\n');
  write(dir, 'showcase/poster.json', JSON.stringify({
    title: 'Thin', results: [{ value: '1000', label: 'users', evidence: '' }, { value: '', label: 'empty', evidence: 'x' }],
    learned: 'Something', learned_evidence: '',
  }));
  const plan = bp.projectSlides(dir, bp.readState(dir));
  assert.deepEqual(plan.slides, []);
  const reason = Object.fromEntries(plan.skipped.map((k) => [k.id, k.reason]));
  assert.match(reason.results, /no "results" with evidence/);
  assert.match(reason.changes, /No change of approach/);
  assert.match(reason.problems, /with a fix/);
  assert.match(reason.learned, /learned_evidence/);
});

test('slides: an unlock that flagged other docs is enough for the "changed my mind" picture', () => {
  const dir = tmp();
  bp.cmdInit(dir, 'Flags');
  for (const s of ['plan', 'design', 'features']) bp.cmdLock(dir, s);
  bp.cmdUnlock(dir, 'design', 'new stack');
  const plan = bp.projectSlides(dir, bp.readState(dir));
  const changes = plan.slides.find((s) => s.id === 'changes');
  assert.ok(changes);
  assert.deepEqual(changes.changes, []);
  assert.deepEqual(changes.flagged, [{ stage: 'Design', staled: ['Features'] }]);
  assert.equal(plan.slides.find((s) => s.id === 'journey').subtitle, '1 of 8 planning docs locked.');
});

test('slides: ML projects show their own stage names', () => {
  const dir = tmp();
  bp.cmdInit(dir, 'Kilns', 'ml');
  for (const s of ['plan', 'design', 'features', 'prd', 'app-flow', 'ui-ux']) bp.cmdLock(dir, s);
  bp.cmdUnlock(dir, 'app-flow', 'new step');
  const plan = bp.projectSlides(dir, bp.readState(dir));
  const journey = plan.slides.find((s) => s.id === 'journey');
  assert.equal(journey.stages.find((s) => s.id === 'app-flow').title, 'Pipeline flow');
  assert.deepEqual(plan.slides.find((s) => s.id === 'changes').flagged, [{ stage: 'Pipeline flow', staled: ['Figures'] }]);
});

test('slides: only the newest three changes and problems are kept; the count still covers all', () => {
  const dec = Array.from({ length: 5 }, (_, i) => `## D-${i + 1} · Topic ${i + 1}: old ${i} → new ${i}\n- Why we changed: reason ${i}\n`).join('\n');
  const log = Array.from({ length: 5 }, (_, i) => `- 2026-01-0${i + 1} · PROBLEM · bug ${i} → fix ${i}`).join('\n');
  const changes = parseDecisions(dec).filter((d) => d.old);
  assert.equal(changes.length, 5);
  assert.equal(changes[0].why, 'reason 0');
  assert.equal(parseLog(log).filter((e) => e.fix).length, 5);
  const state = { stages: {}, history: [] };
  const read = (n) => (n === 'decisions.md' ? dec : n === 'build-log.md' ? log : n === 'tasks.md' ? '- [x] a\n- [ ] b\n' : null);
  const plan = slidePlan({ state, stages: bp.stagesFor('app'), read });
  const s = (id) => plan.slides.find((x) => x.id === id);
  assert.deepEqual(s('changes').changes.map((c) => c.id), ['D-3', 'D-4', 'D-5']);
  assert.deepEqual(s('problems').problems.map((p) => p.problem), ['bug 2', 'bug 3', 'bug 4']);
  assert.equal(s('problems').subtitle, '5 problems solved during the build.');
  assert.deepEqual(s('progress').bars.map((b) => b.label), ['Build tasks done']);
});

test('slides: reasons, problems and fixes written about "the user" stay off the pictures', () => {
  const dec = '## D-1 · Scope: one big version → two versions\n- Why we changed: user said "Use these changes" so something is finished early\n\n' +
    '## D-2 · Map: CartoDB → OpenStreetMap\n- Why we changed: CartoDB tiles now need an API key\n';
  const log = '- 2026-01-01 · PROBLEM · the user picked the wrong file → re-ran with the right one\n' +
    '- 2026-01-02 · PROBLEM · tile names used an underscore → parser accepts both\n';
  const read = (n) => (n === 'decisions.md' ? dec : n === 'build-log.md' ? log : null);
  const plan = slidePlan({ state: { stages: {}, history: [] }, stages: bp.stagesFor('ml'), read });
  const changes = plan.slides.find((x) => x.id === 'changes').changes;
  assert.deepEqual(changes.map((c) => [c.old, c.new, c.why]), [
    ['one big version', 'two versions', ''],
    ['CartoDB', 'OpenStreetMap', 'CartoDB tiles now need an API key'],
  ]);
  const problems = plan.slides.find((x) => x.id === 'problems');
  assert.deepEqual(problems.problems.map((p) => p.problem), ['tile names used an underscore']);
  assert.equal(problems.subtitle, '2 problems solved during the build.');

  const onlyThird = (n) => (n === 'build-log.md' ? '- 2026-01-01 · PROBLEM · Claude suggested a model too big for Kaggle → user picked a smaller one\n' : null);
  const p2 = slidePlan({ state: { stages: {}, history: [] }, stages: bp.stagesFor('app'), read: onlyThird });
  assert.ok(!p2.slides.some((x) => x.id === 'problems'));
  assert.match(p2.skipped.find((k) => k.id === 'problems').reason, /own voice/);
});

test('slides: ordinary lines about an app\'s users or the Claude API stay on the pictures', () => {
  const log = [
    "- 2026-02-01 · PROBLEM · users couldn't sign in on mobile → fixed the cookie domain",
    '- 2026-02-02 · PROBLEM · user table had no index → added one on email',
    '- 2026-02-03 · PROBLEM · called the Claude API too often → cached answers for an hour',
  ].join('\n');
  const dec = "## D-1 · Login: email links → Google sign-in\n- Why we changed: users didn't open the email links on their phones\n";
  const read = (n) => (n === 'build-log.md' ? log : n === 'decisions.md' ? dec : null);
  const plan = slidePlan({ state: { stages: {}, history: [] }, stages: bp.stagesFor('app'), read });
  assert.equal(plan.slides.find((x) => x.id === 'problems').problems.length, 3);
  assert.equal(plan.slides.find((x) => x.id === 'changes').changes[0].why, "users didn't open the email links on their phones");
});

test('slides: the dashboard data, the static demo and the CLI all carry the same plan', () => {
  const payload = bp.statePayload(SAMPLE);
  assert.equal(payload.slides.slides.length, 6);
  const out = path.join(tmp(), 'site');
  buildDemo(SAMPLE, out);
  const demo = JSON.parse(fs.readFileSync(path.join(out, 'demo', 'state.json'), 'utf8'));
  assert.deepEqual(demo.slides, payload.slides);

  const text = spawnSync(process.execPath, [CLI, 'slides', '--dir', SAMPLE], { encoding: 'utf8' });
  assert.equal(text.status, 0, text.stderr);
  assert.match(text.stdout, /2\. What were the results\?/);
  assert.match(text.stdout, /7\. What did it teach me\?/);
  const json = spawnSync(process.execPath, [CLI, 'slides', '--json', '--dir', SAMPLE], { encoding: 'utf8' });
  assert.deepEqual(JSON.parse(json.stdout), payload.slides);
});

test('slides: the dashboard draws every slide kind and offers PNG and ZIP downloads', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'ui', 'index.html'), 'utf8');
  for (const id of ['journey', 'results', 'changes', 'problems', 'progress', 'learned']) assert.ok(html.includes(`sl.id === '${id}'`) || html.includes(`'${id}'`), id);
  assert.match(html, /Download all \(ZIP\)/);
  assert.match(html, /function makeZip/);
  assert.match(html, /data-slide=/);
});

// Git on Windows checks text files out with CRLF line endings.
const crlf = (s) => s.replace(/\r\n?/g, '\n').replace(/\n/g, '\r\n');
const lf = (s) => s.replace(/\r\n?/g, '\n');

test('slides: files with Windows line endings give the same pictures', () => {
  const sampleFile = (name) => fs.readFileSync(path.join(SAMPLE, '.blueprint', name), 'utf8');
  const plans = [lf, crlf].map((convert) => {
    const dir = tmp();
    bp.cmdInit(dir, 'Endings');
    for (const name of ['state.json', 'tasks.md', 'build-log.md', 'decisions.md', 'showcase/poster.json']) write(dir, name, convert(sampleFile(name)));
    return bp.projectSlides(dir, bp.readState(dir));
  });
  assert.ok(byId(plans[1], 'problems'), 'the problems picture is made');
  assert.ok(byId(plans[1], 'changes').changes[0].why, 'the reason for a change is kept');
  assert.deepEqual(plans[1], plans[0]);
});

test('slides: the dashboard page reads files with Windows line endings', () => {
  const html = lf(fs.readFileSync(path.join(__dirname, '..', 'ui', 'index.html'), 'utf8'));
  const grab = (name) => {
    const m = html.match(new RegExp(`^  function ${name}\\([^\\n]*(?:\\}$|\\n[\\s\\S]*?\\n  \\}$)`, 'm'));
    assert.ok(m, `${name} is in ui/index.html`);
    return m[0];
  };
  const names = ['stripComments', 'parseDecisions', 'parseTasks', 'parseLog'];
  const ui = new Function(`${names.map(grab).join('\n')}\nreturn { ${names.join(', ')} };`)();
  for (const [fn, name] of [['parseDecisions', 'decisions.md'], ['parseTasks', 'tasks.md'], ['parseLog', 'build-log.md']]) {
    const text = fs.readFileSync(path.join(SAMPLE, '.blueprint', name), 'utf8');
    assert.deepEqual(ui[fn](crlf(text)), ui[fn](lf(text)), name);
  }
  assert.ok(ui.parseLog(crlf('- 2026-01-02 · PROBLEM · login broke → fixed it\n')).some((e) => e.problem && e.fix === 'fixed it'));
});
