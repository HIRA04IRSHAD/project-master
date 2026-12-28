'use strict';
/*
 * Post pictures: the extra slides that go with the poster at the showcase stage.
 *
 * Every slide is built only from facts already in .blueprint (state.json,
 * tasks.md, build-log.md, decisions.md and showcase/poster.json), and every
 * slide lists where its facts come from. A slide whose facts are missing is
 * left out, with the reason, so nothing is invented to fill a picture.
 *
 * No dependencies and no file access: the caller passes a read(name) function.
 */

const PLANNING_STAGES = 8; // stages 1 to 8 are the planning docs
const MAX = { results: 4, changes: 3, problems: 3, nextUp: 4 };

// Also turns Windows line endings into \n: a leftover \r makes the line patterns below miss.
const stripComments = (s) => String(s || '').replace(/\r\n?/g, '\n').replace(/<!--[\s\S]*?-->/g, '');
const clean = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
const ARROW = /\s*(?:→|->)\s*/;
// Lines written about the person ("user said", "the user picked A") or about the assistant
// don't belong on a picture that goes out under the person's own name.
// Only lines that narrate the person or the assistant are caught; ordinary talk about an
// app's users ("users couldn't sign in") or about the Claude API stays in.
const SAID = '(?:said|says|picked|picks|chose|chooses|asked|asks|wanted|wants|decided|decides|agreed|agrees|confirmed|confirms|preferred|prefers|told|answered|replied|approved|accepted|rejected|requested|selected|typed|tapped|pressed|went\\s+with|is\\s+fine|was\\s+fine|is\\s+happy|was\\s+happy)';
const NOT_OWN_VOICE = new RegExp(
  '\\b(?:the\\s+)?user\\s+' + SAID + '\\b' +
  "|\\b(?:the\\s+)?user['\u2019]s\\s+(?:word|words|choice|pick|answer|request|call|decision|ok|okay|yes)\\b" +
  '|\\b(?:claude|the\\s+assistant|the\\s+mentor|the\\s+ai)\\s+(?:said|says|suggested|suggests|proposed|recommended|recommends|picked|chose|decided|asked|offered|offers|wrote|thinks|thought)\\b',
  'i');
const ownVoice = (s) => !NOT_OWN_VOICE.test(String(s || ''));

/** Checkbox tasks in tasks.md. */
function parseTasks(md) {
  let total = 0; let done = 0;
  for (const l of stripComments(md).split('\n')) {
    const t = l.match(/^\s*[-*+]\s+\[( |x|X)\]\s+/);
    if (!t) continue;
    total++;
    if (t[1] !== ' ') done++;
  }
  return { total, done };
}

/** Lines of build-log.md: "- date · title · text · evidence: x" or "- date · PROBLEM · problem → fix". */
function parseLog(md) {
  const out = [];
  for (const l of stripComments(md).split('\n')) {
    const m = l.match(/^\s*[-*]\s+(.*)$/);
    if (!m) continue;
    const parts = m[1].split(/\s+·\s+/);
    if (parts.length < 2) continue;
    const date = clean(parts[0]);
    if (clean(parts[1]).toUpperCase() !== 'PROBLEM') { out.push({ date, problem: false }); continue; }
    const rest = parts.slice(2).filter((p) => !/^evidence:/i.test(p.trim())).join(' · ');
    const [problem, ...fix] = rest.split(ARROW);
    out.push({ date, problem: true, text: clean(problem), fix: clean(fix.join(' → ')) });
  }
  return out;
}

/** "## D-n · Topic: old → new" entries of decisions.md with their "- Key: value" lines. */
function parseDecisions(md) {
  return stripComments(md).split(/^##\s+/m).slice(1).map((p) => {
    const lines = p.split('\n');
    const m = lines[0].trim().match(/^(D-\d+)\s*[·•:|-]?\s*(.*)$/);
    if (!m) return null;
    const colon = m[2].indexOf(':');
    const topic = clean(colon > -1 ? m[2].slice(0, colon) : m[2]);
    const change = colon > -1 ? m[2].slice(colon + 1) : '';
    const arrow = change.split(ARROW);
    const fields = {};
    for (const l of lines.slice(1)) {
      const f = l.match(/^\s*[-*]\s*([^:]{1,40}):\s*(.*)$/);
      if (f) fields[f[1].trim().toLowerCase()] = clean(f[2]);
    }
    const changed = arrow.length > 1 && clean(arrow[0]) && clean(arrow.slice(1).join(' '));
    return {
      id: m[1], topic,
      old: changed ? clean(arrow[0]) : null,
      new: changed ? clean(arrow.slice(1).join(' → ')) : clean(change),
      why: fields['why we changed'] || fields.why || '',
    };
  }).filter(Boolean);
}

/** Facts with evidence from a poster.json list such as results or stats. */
function evidenced(list, max) {
  return (Array.isArray(list) ? list : [])
    .filter((r) => r && clean(r.value) && clean(r.label) && clean(r.evidence))
    .slice(0, max)
    .map((r) => ({ value: clean(r.value), label: clean(r.label), evidence: clean(r.evidence) }));
}

/**
 * Which post pictures this project can have, and what goes on each.
 *   state:  parsed state.json
 *   stages: stage list for the project's kind (titles may differ per kind)
 *   read:   (name) => file text inside .blueprint, or null
 * Returns { slides, skipped }. Slides are numbered from 2; the poster is 1.
 */
function slidePlan({ state, stages, read }) {
  const slides = []; const skipped = [];
  if (!state || !state.stages) return { slides, skipped: [{ id: 'all', title: 'Post pictures', reason: 'No state.json yet.' }] };
  const text = (name) => { const t = read(name); return typeof t === 'string' ? t : null; };
  const statusOf = (id) => (state.stages[id] && state.stages[id].status) || 'todo';
  const titleOf = (id) => { const s = stages.find((x) => x.id === id); return s ? s.title : id; };

  let poster = null;
  const posterRaw = text('showcase/poster.json');
  if (posterRaw != null) { try { poster = JSON.parse(posterRaw); } catch { poster = null; } }

  const planning = stages.filter((s) => s.n <= PLANNING_STAGES);
  const locked = planning.filter((s) => statusOf(s.id) === 'locked').length;
  const skippedDocs = planning.filter((s) => statusOf(s.id) === 'skipped').length;
  const tasksMd = text('tasks.md');
  const tasks = tasksMd == null ? { total: 0, done: 0 } : parseTasks(tasksMd);
  const log = parseLog(text('build-log.md') || '');
  const solved = log.filter((e) => e.problem && e.text && e.fix);
  const showable = solved.filter((e) => ownVoice(e.text) && ownVoice(e.fix));
  const decisions = parseDecisions(text('decisions.md') || '');
  const changes = decisions.filter((d) => d.old);
  const unlocks = (state.history || []).filter((h) => h && h.action === 'unlock' && Array.isArray(h.staled) && h.staled.length);

  const add = (slide) => slides.push(slide);
  const skip = (id, title, reason) => skipped.push({ id, title, reason });

  // Results: only what the student wrote in poster.json "results", each with evidence.
  const results = evidenced(poster && poster.results, MAX.results);
  if (results.length) {
    add({ id: 'results', title: 'What were the results?', subtitle: clean(poster.title),
      results, sources: results.map((r) => `${r.value} ${r.label}: ${r.evidence}`) });
  } else {
    skip('results', 'What were the results?', poster ? 'poster.json has no "results" with evidence.' : 'No showcase/poster.json yet.');
  }

  // Journey: the ten stages and where each one stands.
  if (locked) {
    add({ id: 'journey', title: 'How did I plan it?',
      subtitle: `${locked} of ${PLANNING_STAGES} planning docs locked` + (skippedDocs ? `, ${skippedDocs} skipped` : '') + '.',
      stages: stages.map((s) => ({ id: s.id, n: s.n, title: s.title, full: s.full || '', status: statusOf(s.id), current: state.current === s.id })),
      sources: [`state.json: ${locked} of ${PLANNING_STAGES} planning stages locked`] });
  } else {
    skip('journey', 'How did I plan it?', 'No planning doc is locked yet.');
  }

  // Changes of mind: decisions with "old → new", and docs an unlock flagged to check again.
  if (changes.length || unlocks.length) {
    const flagged = unlocks.slice(-2).map((h) => ({ stage: titleOf(h.stage), staled: h.staled.map(titleOf) }));
    add({ id: 'changes', title: 'Did I change my mind?',
      subtitle: 'The old choice stays on record, and the docs that depended on it get checked again.',
      changes: changes.slice(-MAX.changes).map((d) => ({ id: d.id, topic: d.topic, old: d.old, new: d.new, why: ownVoice(d.why) ? d.why : '' })),
      flagged,
      sources: [...changes.slice(-MAX.changes).map((d) => `decisions.md ${d.id}`),
        ...unlocks.slice(-2).map((h) => `state.json: unlocking ${h.stage} flagged ${h.staled.join(', ')}`)] });
  } else {
    skip('changes', 'Did I change my mind?', 'No change of approach in decisions.md and no unlock that flagged other docs.');
  }

  // Problems solved: PROBLEM lines of the build log that have a fix.
  if (showable.length) {
    const shown = showable.slice(-MAX.problems);
    add({ id: 'problems', title: 'What went wrong, and how did I fix it?',
      subtitle: `${solved.length} problem${solved.length === 1 ? '' : 's'} solved during the build.`,
      problems: shown.map((e) => ({ date: e.date, problem: e.text, fix: e.fix })),
      sources: shown.map((e) => `build-log.md PROBLEM ${e.date}`) });
  } else {
    skip('problems', 'What went wrong, and how did I fix it?', solved.length
      ? 'Every PROBLEM line is written about "the user", not in their own voice.'
      : 'No PROBLEM line with a fix in build-log.md.');
  }

  // Progress: how much was planned and done.
  if (tasks.total) {
    const bars = [];
    if (locked) bars.push({ label: 'Planning docs locked', done: locked, total: PLANNING_STAGES - skippedDocs, source: 'state.json' });
    bars.push({ label: 'Build tasks done', done: tasks.done, total: tasks.total, source: 'tasks.md' });
    const counts = [];
    if (decisions.length) counts.push({ value: decisions.length, label: 'decisions written down', note: 'With the reason for each one.', source: 'decisions.md' });
    if (solved.length) counts.push({ value: solved.length, label: solved.length === 1 ? 'problem solved' : 'problems solved', note: 'Each one logged with its fix.', source: 'build-log.md' });
    add({ id: 'progress', title: 'What did it take?', subtitle: 'From my task list, build log and decisions.',
      bars, counts,
      sources: [...bars.map((b) => `${b.source}: ${b.done} of ${b.total} ${b.label.toLowerCase()}`), ...counts.map((c) => `${c.source}: ${c.value} ${c.label}`)] });
  } else {
    skip('progress', 'What did it take?', 'No tasks in tasks.md yet.');
  }

  // Lesson: the poster's "learned" line with its evidence, and what is next.
  if (poster && clean(poster.learned) && clean(poster.learned_evidence)) {
    const nextUp = (Array.isArray(poster.next_up) ? poster.next_up : []).map(clean).filter(Boolean).slice(0, MAX.nextUp);
    add({ id: 'learned', title: 'What did it teach me?', learned: clean(poster.learned), evidence: clean(poster.learned_evidence), nextUp,
      sources: [`poster.json learned_evidence: ${clean(poster.learned_evidence)}`, ...(nextUp.length ? ['poster.json next_up (not built yet)'] : [])] });
  } else {
    skip('learned', 'What did it teach me?', poster ? 'poster.json has no "learned" line with "learned_evidence".' : 'No showcase/poster.json yet.');
  }

  slides.forEach((s, i) => { s.n = i + 2; });
  return { slides, skipped };
}

module.exports = { slidePlan, parseTasks, parseLog, parseDecisions, PLANNING_STAGES };
