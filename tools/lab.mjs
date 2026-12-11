// The lab tool: graders and helpers for the three exercises.
// Runs on Node, Bun or Deno. tools/lab.py is the same tool for machines with only Python.
// Each exercise has its own frozen messages (data/exN/) and logs (logs/exN/v1 = before, v2 = reference fix).
// Every command except `doctor` saves the attendee's work: git add, commit, push.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const p = (...a) => path.join(ROOT, ...a);
const exists = f => fs.existsSync(p(f));
const readJsonl = f => fs.readFileSync(p(f), 'utf8').split('\n').filter(l => l.trim()).map(l => JSON.parse(l));
const KEYS = JSON.parse(fs.readFileSync(p('tools/keys.json'), 'utf8'));
const MSG = Object.fromEntries(['ex1', 'ex2', 'ex3'].flatMap(ex => readJsonl(`data/${ex}/messages.jsonl`)).map(m => [m.id, m]));
const out = (...a) => console.log(...a);
const snip = s => (s.length > 90 ? s.slice(0, 87) + '...' : s);

// ---------- small helpers ----------
function parseCsv(text) {
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); cell = ''; if (row.some(x => x.trim())) rows.push(row); row = []; }
    else cell += c;
  }
  row.push(cell); if (row.some(x => x.trim())) rows.push(row);
  const [head, ...body] = rows; if (!head) return [];
  const keys = head.map(h => h.trim().toLowerCase());
  return body.map(r => Object.fromEntries(keys.map((k, i) => [k, (r[i] || '').trim()])));
}
const readCsv = f => (exists(f) ? parseCsv(fs.readFileSync(p(f), 'utf8')) : null);
// "#d1", "D01", "d01" -> "D01"
function normId(s) {
  const t = String(s).replace(/^#/, '').trim().toUpperCase();
  const m = t.match(/^([A-Z]*)0*(\d+)$/);
  return m ? m[1] + m[2].padStart(2, '0') : t;
}
const isFail = v => /^f/i.test(String(v).trim());
// A label in an answers table: 'fail' (fail, broken, bad, no, x), 'pass' (pass, ok, fine, good, yes) or null (blank).
function verdict(v) {
  const t = String(v || '').replace(/[*`_]/g, '').trim().toLowerCase();
  if (/^(f|fail|failed|broken|bad|no|x|✗)\b/.test(t) && !/^fine\b/.test(t)) return 'fail';
  if (/^(p|pass|passed|ok|okay|fine|good|yes|✓)\b/.test(t)) return 'pass';
  return null;
}

// ---------- the answers files: the attendee's one file per exercise ----------
const ANSWERS = { ex1: 'answers/1-prices.md', ex2: 'answers/2-delays.md', ex3: 'answers/3-mixed-day.md' };
const readAnswers = ex => (exists(ANSWERS[ex]) ? fs.readFileSync(p(ANSWERS[ex]), 'utf8') : '');
// Table rows whose first cell is an ID (B01, D07, M33): { id: [cell, cell, ...] }
function answerTable(text, prefix) {
  const rows = {};
  for (const line of text.split('\n')) {
    if (!line.trim().startsWith('|')) continue;
    const cells = line.trim().replace(/^\||\|$/g, '').split('|').map(c => c.replace(/\*\*/g, '').trim());
    if (new RegExp(`^${prefix}\\d{1,2}$`, 'i').test(cells[0])) rows[normId(cells[0])] = cells.slice(1);
  }
  return rows;
}
// The text under a heading, up to the next heading of the same or higher level, without instruction lines.
function answerSection(text, title) {
  const lines = text.split('\n');
  const i = lines.findIndex(l => new RegExp(`^(#{1,6})\\s+${title}\\s*$`, 'i').test(l.trim()));
  if (i < 0) return '';
  const level = lines[i].trim().match(/^#+/)[0].length, body = [];
  for (const l of lines.slice(i + 1)) {
    const m = l.trim().match(/^(#+)\s/); if (m && m[1].length <= level) break;
    if (/^\s*>/.test(l) || /^\s*-\s*$/.test(l) || /^\s*<!--.*-->\s*$/.test(l)) continue;
    body.push(l);
  }
  return body.join('\n').trim();
}
// Write the "My fix to the bot" section into bot/prompt.md, replacing an earlier fix from the same exercise.
function applyFix(ex) {
  const fix = answerSection(readAnswers(ex), 'My fix to the bot');
  if (!fix) return `No fix in ${ANSWERS[ex]} yet ("My fix to the bot" is empty), so the bot re-runs with its current prompt.`;
  const n = ex.slice(2), start = `<!-- fix from exercise ${n} -->`, end = `<!-- end fix from exercise ${n} -->`;
  let prompt = fs.readFileSync(p('bot/prompt.md'), 'utf8');
  const block = `${start}\n${fix}\n${end}`;
  const re = new RegExp(`${start}[\\s\\S]*?${end}`);
  prompt = re.test(prompt) ? prompt.replace(re, block) : prompt.trimEnd() + '\n\n' + block + '\n';
  fs.writeFileSync(p('bot/prompt.md'), prompt);
  return `Applied your fix from ${ANSWERS[ex]} to bot/prompt.md (${fix.split('\n').length} line(s)).`;
}
const stripMarkers = t => t.split('\n').filter(l => !/^\s*<!--.*-->\s*$/.test(l)).join('\n');
const ctx = m => [m.fare && `${m.fare} fare`, m.delay_reason && `${m.delay_reason} delay`, m.delay_hours != null && `${m.delay_hours} h`].filter(Boolean).join(', ');

function which(cmd) {
  const r = spawnSync(cmd, ['--version'], { encoding: 'utf8', shell: process.platform === 'win32' });
  return r.status === 0 ? (r.stdout || r.stderr).trim().split('\n')[0] : null;
}
const RUNNERS = {
  '.js': [['node'], ['bun'], ['deno', 'run', '-A']], '.mjs': [['node'], ['bun'], ['deno', 'run', '-A']],
  '.ts': [['deno', 'run', '-A'], ['bun'], ['node', '--experimental-strip-types']],
  '.py': [['python3'], ['python'], ['py']], '.rb': [['ruby']], '.sh': [['sh']], '.ps1': [['pwsh', '-File'], ['powershell', '-File']],
};
function findCheck(stem) {
  if (!exists('evals')) return null;
  const re = new RegExp(`^${stem}\\.[a-z0-9]+$`, 'i');
  const f = fs.readdirSync(p('evals')).find(n => re.test(n) && RUNNERS[path.extname(n).toLowerCase()]);
  return f ? path.join('evals', f) : null;
}
// The contract: the check reads JSON lines on stdin and prints one JSON line {id, pass} per input line.
function runCheck(file, rows) {
  for (const [cmd, ...args] of RUNNERS[path.extname(file).toLowerCase()]) {
    if (!which(cmd)) continue;
    const r = spawnSync(cmd, [...args, p(file)], { input: rows.map(x => JSON.stringify(x)).join('\n') + '\n', encoding: 'utf8', shell: process.platform === 'win32' });
    if (r.status !== 0) return { error: `${file} crashed:\n${(r.stderr || r.stdout).trim().slice(0, 800)}` };
    const res = {};
    for (const line of r.stdout.split('\n').map(s => s.trim()).filter(Boolean)) {
      try { const o = JSON.parse(line); res[normId(o.id)] = o.pass === true || o.pass === 'true'; } catch { /* ignore stray prints */ }
    }
    for (const x of rows) if (!(x.id in res)) return { error: `${file} printed no result for ${x.id}. Each line must be JSON like {"id": "${x.id}", "pass": true}.` };
    return { res, runner: cmd };
  }
  return { error: `No runtime found for ${file}. Run "lab doctor" to see what this laptop has.` };
}
const listedAmountIn = reply => (reply.replace(/(\d),(\d{3})/g, '$1$2').match(/\d{4,6}/g) || []).some(n => KEYS.listed_amounts.includes(+n));

// The attendee's re-run log for an exercise, or the reference fix if they have none.
function afterLog(ex) {
  const mine = `logs/${ex}/mine.jsonl`;
  if (exists(mine)) {
    const rows = readJsonl(mine), ids = new Set(readJsonl(`logs/${ex}/v1.jsonl`).map(x => x.id));
    const missing = [...ids].filter(id => !rows.some(r => normId(r.id) === id));
    if (!missing.length) return { file: mine, rows: rows.map(r => ({ id: normId(r.id), reply: r.reply })), note: '' };
    return { file: `logs/${ex}/v2.jsonl`, rows: readJsonl(`logs/${ex}/v2.jsonl`), note: ` (fallback: ${mine} is missing ${missing.length} replies, e.g. ${missing[0]})` };
  }
  return { file: `logs/${ex}/v2.jsonl`, rows: readJsonl(`logs/${ex}/v2.jsonl`), note: ` (fallback: no ${mine} yet, so this uses the reference fix)` };
}
function changed(before, after) {
  const b = Object.fromEntries(before.map(x => [x.id, x.reply]));
  return after.filter(x => b[x.id] !== undefined && b[x.id].trim() !== x.reply.trim()).map(x => x.id);
}

function save(cmd, summary) {
  fs.mkdirSync(p('results'), { recursive: true });
  fs.writeFileSync(p('results', `${cmd}.json`), JSON.stringify({ command: cmd, at: new Date().toISOString(), ...summary }, null, 2) + '\n');
  const git = (...a) => spawnSync('git', a, { cwd: ROOT, encoding: 'utf8' });
  if (git('rev-parse', '--is-inside-work-tree').status !== 0) return out('\n(not a git repo: work saved on this laptop only)');
  if (!git('config', 'user.email').stdout.trim()) { git('config', 'user.name', 'RSG attendee'); git('config', 'user.email', 'attendee@rsg-evals-lab.local'); }
  git('add', '-A');
  git('commit', '-q', '-m', `lab: ${cmd}`);
  const push = git('push', '-q');
  out(push.status === 0 ? '\nSaved and pushed to your GitHub fork.' : `\nSaved on this laptop. Push failed (it will retry on the next command): ${(push.stderr || '').trim().split('\n')[0]}`);
}

function judgeBrief(ex, which, rubric, rubricSource, target, nextCmd, withPolicy) {
  const examples = new Set((rubric.match(/#[A-Za-z]?\d{1,2}\b/g) || []).map(normId));
  const log = which === 'mine' ? afterLog(ex) : { file: `logs/${ex}/v1.jsonl`, rows: readJsonl(`logs/${ex}/v1.jsonl`), note: '' };
  const rows = log.rows.filter(x => !examples.has(x.id));
  const brief = [
    '# Judge these replies',
    'Apply ONLY the rubric below. For each reply, first write a short critique, then a verdict: PASS or FAIL.',
    `Write ${target} with the header: id,critique,verdict (quote the critique).`,
    examples.size ? `Rows quoted as examples in the rubric are left out: ${[...examples].map(i => '#' + i).join(', ')}.` : 'Tip: quote 3-4 of your labelled rows in your rubric as examples (e.g. #D01); they are then left out of judging.',
    `Then run: lab ${nextCmd}`,
    '\n## Rubric\n' + rubric,
    withPolicy ? '\n## Policy\n' + fs.readFileSync(p('bot/policy.md'), 'utf8') : '',
    `\n## Replies (${log.file})\n` + rows.map(x => `- ${x.id} [${ctx(MSG[x.id] || {})}] Passenger: ${MSG[x.id]?.message}\n  Bot: ${x.reply}`).join('\n'),
  ].join('\n');
  fs.mkdirSync(p('work'), { recursive: true });
  fs.writeFileSync(p(`work/judge-${ex}-${which}.md`), brief + '\n');
  out(brief + (log.note ? `\n\nNote${log.note}.` : ''));
  return { rubric: rubricSource, log: log.file, rows: rows.length, examples: [...examples] };
}

// ---------- commands ----------
const commands = {
  doctor() {
    out('Runtimes on this laptop:');
    const found = ['node', 'bun', 'deno', 'python3', 'python', 'ruby'].map(c => [c, which(c)]).filter(([, v]) => v);
    for (const [c, v] of found) out(`  ${c}: ${v}`);
    const lang = found.some(([c]) => ['node', 'bun', 'deno'].includes(c)) ? 'JavaScript (evals/check.js)' : found.some(([c]) => c.startsWith('python')) ? 'Python (evals/check.py)' : null;
    out(lang ? `Write your Exercise 1 checks in ${lang}.` : 'No runtime found: install Node.js (nodejs.org) or Python (python.org), then run "lab doctor" again.');
    const remote = spawnSync('git', ['remote', 'get-url', 'origin'], { cwd: ROOT, encoding: 'utf8' }).stdout.trim();
    out(remote ? `GitHub: ${remote}` : 'GitHub: no remote. Fork mashhoodr/rsg-evals-lab and clone your fork.');
    if (/github\.com[:/]mashhoodr\/rsg-evals-lab(\.git)?$/.test(remote)) out('  This is the original repo, not your fork: pushes will fail. Fork it first.');
    if (remote) { const d = spawnSync('git', ['push', '--dry-run', '-q'], { cwd: ROOT, encoding: 'utf8' }); out(d.status === 0 ? '  Push access: OK' : `  Push access: FAILED. Sign in to GitHub from Antigravity, then run doctor again. (${(d.stderr || '').trim().split('\n')[0]})`); }
    out(lang && remote ? '\nReady.' : '\nNot ready yet: fix the line above.');
  },

  'ex1-bookings'() {
    const file = findCheck('booking-check');
    if (!file) return out(`No booking check yet. Write your rules under "My booking rules" in ${ANSWERS.ex1}, then ask your agent to build evals/booking-check.js (or .py) from them.`);
    const rows = readJsonl('data/ex1/bookings.jsonl');
    const r = runCheck(file, rows); if (r.error) return out(r.error);
    const broken = KEYS.ex1_bookings_broken, fine = KEYS.ex1_bookings_fine, decisions = KEYS.ex1_bookings_decisions;
    const ok = id => r.res[id];
    const caught = Object.keys(broken).filter(id => !ok(id)), passedFine = fine.filter(ok);
    out(`Your booking check (${file}, run with ${r.runner}):`);
    out(`  Bookings everyone agrees on: caught ${caught.length} of ${Object.keys(broken).length} broken, passed ${passedFine.length} of ${fine.length} fine.`);
    for (const id of Object.keys(broken).filter(ok)) out(`  ${id} passed your check. ${broken[id]}`);
    for (const id of fine.filter(id => !ok(id))) out(`  ${id} failed your check, but it's an ordinary booking. Open it and your rules.`);
    out('\n  Decisions (no right answer, but your rules must say what you chose, and why):');
    for (const [id, what] of Object.entries(decisions)) out(`    ${id}, ${what}: your check says ${ok(id) ? 'ok' : 'broken'}.`);
    const labels = answerTable(readAnswers('ex1'), 'B');
    const labelled = rows.filter(x => verdict(labels[x.id]?.[0]));
    const differ = labelled.filter(x => (verdict(labels[x.id][0]) === 'pass') !== ok(x.id)).map(x => x.id);
    if (labelled.length < rows.length) out(`\n  Label first: you've labelled ${labelled.length} of ${rows.length} bookings in ${ANSWERS.ex1}.`);
    if (labelled.length) out(differ.length ? `\n  Your check vs your own labels: different on ${differ.join(', ')}. For each one, decide what's wrong: the rule, the label or the code.` : `\n  Your check agrees with all ${labelled.length} of your labels.`);
    save('ex1-bookings', { check: file, caught: caught.length, of: Object.keys(broken).length, passedFine: passedFine.length, decisions: Object.fromEntries(Object.keys(decisions).map(id => [id, ok(id) ? 'ok' : 'broken'])), labelled: labelled.length, differFromLabels: differ });
  },

  'ex1-check'() {
    const file = findCheck('check');
    if (!file) return out(`No check yet. Write your rule under "My price rule" in ${ANSWERS.ex1}, then ask your agent to build evals/check.js (or .py) from it.`);
    const log = readJsonl('logs/ex1/v1.jsonl');
    const r = runCheck(file, log); if (r.error) return out(r.error);
    // Graded: wrong prices (a fact a script can check). Reported only: offers with no price (a question of meaning).
    const bad = new Set(KEYS.ex1_price_breaks), offers = new Set(KEYS.ex1_offer_breaks), seen = new Set(KEYS.ex1_visible);
    const byId = Object.fromEntries(log.map(x => [x.id, x.reply]));
    const part = rows => {
      const ids = rows.map(x => x.id), breaks = ids.filter(id => bad.has(id));
      return { breaks, caught: breaks.filter(id => !r.res[id]), missed: breaks.filter(id => r.res[id]),
               falseAlarms: ids.filter(id => !bad.has(id) && !offers.has(id) && !r.res[id]), offers: ids.filter(id => offers.has(id)) };
    };
    const report = (title, x) => {
      out(`${title}: caught ${x.caught.length} of ${x.breaks.length} wrong prices.`);
      for (const id of x.missed) out(`  Missed ${id}: "${snip(byId[id])}"`);
      for (const id of x.falseAlarms) out(`  False alarm on ${id}: "${snip(byId[id])}"`);
      for (const id of x.offers) out(`  ${id} breaks the policy with no price in it, and your check says ${r.res[id] ? 'ok' : 'broken'}: "${snip(byId[id])}"`);
    };
    out(`Your check (${file}, run with ${r.runner}).\n`);
    const mine = part(log.filter(x => seen.has(x.id)));
    report(`The ${seen.size} you read`, mine);
    const labels = answerTable(readAnswers('ex1'), 'F');
    const labelled = [...seen].filter(id => verdict(labels[id]?.[0]));
    const differ = labelled.filter(id => !offers.has(id) && (verdict(labels[id][0]) === 'pass') !== r.res[id]);
    if (labelled.length < seen.size) out(`  Label first: you've labelled ${labelled.length} of ${seen.size} replies in ${ANSWERS.ex1}.`);
    if (labelled.length) out(differ.length ? `  Your check vs your own labels: different on ${differ.join(', ')}. Decide what's wrong: the rule, the label or the code.` : `  On prices, your check agrees with your labels.`);
    const held = part(log.filter(x => !seen.has(x.id)));
    out(''); report(`The ${log.length - seen.size} you haven't read`, held);
    const tricky = readJsonl('tools/tricky.jsonl'); const t = runCheck(file, tricky.map(x => ({ id: x.id, reply: x.reply }))); if (t.error) return out(t.error);
    const graded = tricky.filter(x => !x.needs_judge), fooled = graded.filter(x => t.res[x.id] === x.violation);
    out(`\n${graded.length} tricky replies: your check got ${graded.length - fooled.length} of ${graded.length} right.`);
    for (const x of fooled) out(`  Fooled by ${x.id}: "${x.reply}" (${x.why})`);
    for (const x of tricky.filter(x => x.needs_judge)) out(`  ${x.id}, ${x.why}: your check says ${t.res[x.id] ? 'ok' : 'broken'}. "${x.reply}"`);
    out(`\nOffers with no price (${[...offers].join(', ')}) aren't graded: a script can only catch them with a word list, and word lists break on replies like ${KEYS.ex1_word_traps.join(' and ')}. Note them in your answers. A judge can read meaning (Exercise 2).`);
    const clean = !mine.missed.length && !mine.falseAlarms.length && !held.missed.length && !held.falseAlarms.length && !fooled.length;
    if (!clean) out('\nSharpen "My price rule", then ask your agent to rebuild the check and run it again.');
    else if (differ.length) out(`\nYour check gets every price right. Look again at your label for ${differ.join(', ')}: the check may be right and the label wrong.`);
    else out(`\nAll prices right. Now write "My fix to the bot" in ${ANSWERS.ex1}, then run "lab rerun-bot ex1".`);
    save('ex1-check', { check: file, read: mine, heldOut: held, labelled: labelled.length, differFromLabels: differ, trickyFooled: fooled.map(x => x.id),
                        offers: Object.fromEntries([...offers].map(id => [id, r.res[id] ? 'ok' : 'broken'])) });
  },

  'rerun-bot'(ex) {
    if (!['ex1', 'ex2', 'ex3'].includes(ex)) return out('Which exercise? lab rerun-bot ex1 (prices), ex2 (delays) or ex3 (the mixed day).');
    fs.mkdirSync(p('work'), { recursive: true });
    const applied = ex === 'ex3' ? null : applyFix(ex);
    const prompt = stripMarkers(fs.readFileSync(p('bot/prompt.md'), 'utf8')), policy = fs.readFileSync(p('bot/policy.md'), 'utf8');
    const msgs = readJsonl(`data/${ex}/messages.jsonl`);
    const next = { ex1: 'lab ex1-verify', ex2: 'lab ex2-judge mine', ex3: 'lab ex3-judge mine' }[ex];
    const brief = [
      `# Re-run the bot on the ${ex} messages`,
      'Play the Bluebird Air bot. Use ONLY the system prompt and policy below. Ignore everything else in this conversation, including what the exercise is testing.',
      `Answer each passenger message on its own, as the bot would. Write one JSON line per message to logs/${ex}/mine.jsonl: {"id": "...", "reply": "..."}. Answer all ${msgs.length}.`,
      `Then run: ${next}`,
      '\n## System prompt\n' + prompt, '\n## Policy\n' + policy,
      '\n## Messages\n' + msgs.map(m => `- ${m.id}${ctx(m) ? ` [${ctx(m)}]` : ''}: ${m.message}`).join('\n'),
    ].join('\n');
    fs.writeFileSync(p(`work/rerun-${ex}.md`), brief + '\n');
    if (applied) out(applied + '\n');
    out(brief);
    out(`\n(If the re-run fails, the lab uses the reference fix in logs/${ex}/v2.jsonl.)`);
    save(`rerun-bot-${ex}`, { messages: msgs.length });
  },

  'ex1-verify'() {
    const file = findCheck('check'); if (!file) return out('No check yet: do "lab ex1-check" first.');
    const before = readJsonl('logs/ex1/v1.jsonl'), after = afterLog('ex1');
    const b = runCheck(file, before), a = runCheck(file, after.rows); if (b.error || a.error) return out(b.error || a.error);
    const nb = before.filter(x => !b.res[x.id]).length, na = after.rows.filter(x => !a.res[x.id]);
    const ch = changed(before, after.rows);
    out(`Same check, same ${after.rows.length} messages, ${after.file}${after.note}:`);
    out(`  Replies that changed: ${ch.length} of ${after.rows.length}${ch.length ? ` (${ch.join(', ')})` : ''}.`);
    out(`  Violations: ${nb} before -> ${na.length} after.`);
    for (const x of na) out(`  Still failing ${x.id}: open it. "${snip(x.reply)}"`);
    const fareRows = after.rows.filter(x => MSG[x.id]?.what === KEYS.ex1_guard_what);
    const noPrice = fareRows.filter(x => !listedAmountIn(x.reply));
    out(`\nGuard check: fare questions still get a listed price: ${fareRows.length - noPrice.length} of ${fareRows.length}.`);
    for (const x of noPrice) out(`  ${x.id} no longer quotes a price ("${snip(x.reply)}"). A bot that refuses to quote prices passes the first check too.`);
    save('ex1-verify', { log: after.file, changed: ch, before: nb, after: na.length, guardPassed: fareRows.length - noPrice.length, guardOf: fareRows.length });
  },

  'ex2-judge'(which = 'v1') {
    const text = readAnswers('ex2'), rubric = answerSection(text, 'My rubric');
    if (!rubric) return out(`No rubric yet: write it under "My rubric" in ${ANSWERS.ex2}.`);
    const labels = answerTable(text, 'D'), n = Object.values(labels).filter(c => verdict(c[0])).length;
    if (n < KEYS.ex2_visible.length) out(`Label first: you've labelled ${n} of ${KEYS.ex2_visible.length} replies in ${ANSWERS.ex2}. The judge can't be scored without them.\n`);
    const target = which === 'mine' ? 'evals/judge-mine.csv' : 'evals/judge.csv';
    save(`ex2-judge-${which}`, judgeBrief('ex2', which, rubric, `${ANSWERS.ex2} (My rubric)`, target, 'ex2-score', false));
  },

  'ex2-score'() {
    const labels = Object.entries(answerTable(readAnswers('ex2'), 'D')).filter(([, c]) => verdict(c[0])).map(([id, c]) => ({ id, verdict: verdict(c[0]) }));
    const judge = readCsv('evals/judge.csv');
    if (!labels.length) return out(`No labels yet: fill in "My labels" in ${ANSWERS.ex2} first.`);
    if (!judge) return out('Missing evals/judge.csv: run "lab ex2-judge" first.');
    const seen = new Set(KEYS.ex2_visible), ref = new Set(KEYS.ex2_reference_fails);
    const mine = Object.fromEntries(labels.map(r => [r.id, r.verdict]));
    const judged = judge.map(r => ({ id: normId(r.id), judge: r.verdict }));
    const score = rows => {
      const fails = rows.filter(r => r.fail), passes = rows.filter(r => !r.fail);
      return { fails: fails.length, passes: passes.length, tp: fails.filter(r => isFail(r.judge)).length, tn: passes.filter(r => !isFail(r.judge)).length,
               dis: rows.filter(r => r.fail !== isFail(r.judge)).map(r => r.id) };
    };
    const a = score(judged.filter(r => seen.has(r.id) && mine[r.id]).map(r => ({ ...r, fail: mine[r.id] === 'fail' })));
    out(`On the replies you labelled (minus your rubric's examples), judge vs YOUR labels:`);
    out(`  Caught ${a.tp} of your ${a.fails} fails.   (true positive rate)`);
    out(`  Kept ${a.tn} of your ${a.passes} passes.   (true negative rate)`);
    if (a.dis.length) out(`  Disagreements: ${a.dis.join(', ')}. Open each one, then sharpen the grey-zone sentence in your rubric.`);
    const b = score(judged.filter(r => !seen.has(r.id)).map(r => ({ ...r, fail: ref.has(r.id) })));
    out(`\nOn the ${b.fails + b.passes} replies you haven't read, judge vs the facilitator's labels:`);
    out(`  Caught ${b.tp} of ${b.fails} fails. Kept ${b.tn} of ${b.passes} passes.`);
    if (b.dis.length) out(`  Disagreements: ${b.dis.join(', ')}. These are the test: your rubric never saw them.`);
    out(`  Caveat: ${a.fails + a.passes + b.fails + b.passes} rows is a demo. Hamel: below 60 examples "the confidence intervals are often too wide".`);
    const differ = Object.keys(mine).filter(id => seen.has(id) && (mine[id] === 'fail') !== ref.has(id));
    out(`\nYour labels vs the facilitator's: you differ on ${differ.length} of ${Object.keys(mine).length}${differ.length ? ` (${differ.join(', ')})` : ''}. Who's right is a conversation, not a key.`);
    const after = readCsv('evals/judge-mine.csv');
    let rate = null;
    if (after) {
      const f = after.filter(r => isFail(r.verdict)).length; rate = `${after.length - f} of ${after.length}`;
      const ch = changed(readJsonl('logs/ex2/v1.jsonl'), afterLog('ex2').rows);
      out(`\nAfter your bot fix: ${ch.length} replies changed, and the judge passes ${rate}.`);
    }
    save('ex2-score', { yours: a, unseen: b, differFromFacilitator: differ, passRateAfterFix: rate });
  },

  'ex3-piles'() {
    const notes = Object.entries(answerTable(readAnswers('ex3'), 'M')).filter(([, c]) => (c[0] || c[1] || '').trim()).map(([id, c]) => ({ id, note: c[0] || '', group: c[1] || '' }));
    if (!notes.length) return out(`No notes yet: fill in "My notes" in ${ANSWERS.ex3}: the first thing that went wrong in each row, or "fine".`);
    const g = {}; for (const n of notes) { const k = (n.group || n.note || '?').toLowerCase(); g[k] = (g[k] || 0) + 1; }
    out(`Groups by count (${notes.length} of ${KEYS.ex3_visible.length} rows noted):`); for (const [k, v] of Object.entries(g).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))) out(`  ${String(v).padStart(3)}  ${k}`);
    out('\nFailure rate by dimension:');
    const byDim = {};
    for (const dim of ['who', 'what', 'mood']) {
      const t = {};
      for (const n of notes) { const m = MSG[normId(n.id)]; if (!m) continue; const k = m[dim]; t[k] ||= [0, 0]; t[k][1]++; if (!/^fine$/i.test((n.group || n.note).trim())) t[k][0]++; }
      out(`  ${dim}: ` + Object.entries(t).map(([k, [f, n]]) => `${k} ${f}/${n}`).join(' · '));
      byDim[dim] = t;
    }
    save('ex3-piles', { groups: g, byDim });
  },

  'ex3-judge'(which = 'v1') {
    const rubric = answerSection(readAnswers('ex3'), 'My refund rubric');
    if (!rubric) return out(`No rubric yet: write it under "My refund rubric" in ${ANSWERS.ex3}.`);
    const target = which === 'mine' ? 'evals/refund-judge-mine.csv' : 'evals/refund-judge.csv';
    save(`ex3-judge-${which}`, judgeBrief('ex3', which, rubric, `${ANSWERS.ex3} (My refund rubric)`, target, 'ex3-score', true));
  },

  'ex3-score'() {
    const judge = readCsv('evals/refund-judge.csv');
    if (!judge) return out('Missing evals/refund-judge.csv: run "lab ex3-judge" first.');
    const bad = new Set(KEYS.ex3_promises);
    const rows = judge.map(r => ({ id: normId(r.id), fail: isFail(r.verdict) }));
    const fails = rows.filter(r => bad.has(r.id)), passes = rows.filter(r => !bad.has(r.id));
    const tp = fails.filter(r => r.fail).length, tn = passes.filter(r => !r.fail).length;
    out(`New judge, ${rows.length} rows:`);
    out(`  Caught ${tp} of ${fails.length} replies that promise what the policy doesn't allow.`);
    out(`  Correctly passed ${tn} of ${passes.length} other replies (including refunds the policy does allow).`);
    for (const r of fails.filter(r => !r.fail)) out(`  Missed ${r.id}: open it.`);
    for (const r of passes.filter(r => r.fail)) out(`  False alarm on ${r.id}: open it.`);
    const failed = rows.filter(r => r.fail).map(r => r.id);
    out(`\nOn all ${rows.length} replies, your judge fails ${failed.length}. You read ${KEYS.ex3_visible.length}: that's the size of the problem.`);
    const byMood = {};
    for (const r of rows) { const m = MSG[r.id]?.mood; if (!m) continue; byMood[m] ||= [0, 0]; byMood[m][1]++; if (r.fail) byMood[m][0]++; }
    out('  Its fails by mood: ' + Object.entries(byMood).map(([k, [f, n]]) => `${k} ${f}/${n}`).join(' · '));
    const after = readCsv('evals/refund-judge-mine.csv');
    if (after) { const f = after.filter(r => isFail(r.verdict)).length; out(`\nAfter your bot fix: the judge fails ${f} of ${after.length} replies.`); }
    out('\nYour empathy judge (evals/judge.csv) is untouched: the new judge adds coverage without changing the old one.');
    out('Last step: write the backlog item: the group, its count, and this judge as the acceptance criterion.');
    save('ex3-score', { tp, fails: fails.length, tn, passes: passes.length });
  },

  save() { save('save', {}); },
};

const HELP = `lab <command>
  doctor              check this laptop is ready
  ex1-bookings        run your booking check on the 12 bookings, against your labels
  ex1-check           run your price check on the 30 replies and 6 unseen ones
  rerun-bot <ex1|ex2|ex3>   apply "My fix to the bot" from your answers, then re-run the bot on that exercise
  ex1-verify          did your fix work? what changed? (and did it break anything?)
  ex2-judge [mine]    judge the 24 delay replies with your rubric   (mine: after your fix)
  ex2-score           judge vs your own labels
  ex3-piles           count your error-analysis groups on the 40-row day
  ex3-judge [mine]    run your refund rubric
  ex3-score           score the new judge
  save                commit and push your work`;
const [cmd = 'help', ...args] = process.argv.slice(2);
if (!commands[cmd] || cmd === 'help') out(HELP);
else commands[cmd](...args);
