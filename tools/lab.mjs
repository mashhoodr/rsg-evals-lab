// The lab tool: graders and helpers for the three exercises.
// Runs on Node, Bun or Deno. tools/lab.py is the same tool for machines with only Python.
// Every command except `doctor` saves the attendee's work: git add, commit, push.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const p = (...a) => path.join(ROOT, ...a);
const exists = f => fs.existsSync(p(f));
const readJsonl = f => fs.readFileSync(p(f), 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
const KEYS = JSON.parse(fs.readFileSync(p('tools/keys.json'), 'utf8'));
const MESSAGES = Object.fromEntries(readJsonl('data/messages.jsonl').map(m => [m.id, m]));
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
const normId = s => String(s).replace(/^#/, '').trim().padStart(2, '0');
const isFail = v => /^f/i.test(String(v).trim());

function which(cmd) {
  const r = spawnSync(cmd, ['--version'], { encoding: 'utf8', shell: process.platform === 'win32' });
  return r.status === 0 ? (r.stdout || r.stderr).trim().split('\n')[0] : null;
}
const RUNNERS = {
  '.js': [['node'], ['bun'], ['deno', 'run', '-A']], '.mjs': [['node'], ['bun'], ['deno', 'run', '-A']],
  '.ts': [['deno', 'run', '-A'], ['bun'], ['node', '--experimental-strip-types']],
  '.py': [['python3'], ['python'], ['py']], '.rb': [['ruby']], '.sh': [['sh']], '.ps1': [['pwsh', '-File'], ['powershell', '-File']],
};
function findCheck() {
  if (!exists('evals')) return null;
  const f = fs.readdirSync(p('evals')).find(n => /^check\.[a-z0-9]+$/i.test(n) && RUNNERS[path.extname(n).toLowerCase()]);
  return f ? path.join('evals', f) : null;
}
// The contract: the check reads JSON lines {id, reply} on stdin and prints JSON lines {id, pass}.
function runCheck(file, rows) {
  for (const [cmd, ...args] of RUNNERS[path.extname(file).toLowerCase()]) {
    if (!which(cmd)) continue;
    const r = spawnSync(cmd, [...args, p(file)], { input: rows.map(x => JSON.stringify({ id: x.id, reply: x.reply })).join('\n') + '\n', encoding: 'utf8', shell: process.platform === 'win32' });
    if (r.status !== 0) return { error: `${file} crashed:\n${(r.stderr || r.stdout).trim().slice(0, 800)}` };
    const res = {};
    for (const line of r.stdout.split('\n').map(s => s.trim()).filter(Boolean)) {
      try { const o = JSON.parse(line); res[normId(o.id)] = o.pass === true || o.pass === 'true'; } catch { /* ignore stray prints */ }
    }
    for (const x of rows) if (!(x.id in res)) return { error: `${file} printed no result for #${x.id}. Each line must be JSON like {"id": "${x.id}", "pass": true}.` };
    return { res, runner: cmd };
  }
  return { error: `No runtime found for ${file}. Run "lab doctor" to see what this laptop has.` };
}
const listedAmountIn = reply => (reply.replace(/(\d),(\d{3})/g, '$1$2').match(/\d{4,6}/g) || []).some(n => KEYS.listed_amounts.includes(+n));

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
function pickLog(name) {
  if (name && exists(`logs/${name}.jsonl`)) return `logs/${name}.jsonl`;
  return null;
}

// ---------- commands ----------
const commands = {
  doctor() {
    out('Runtimes on this laptop:');
    const found = ['node', 'bun', 'deno', 'python3', 'python', 'ruby'].map(c => [c, which(c)]).filter(([, v]) => v);
    for (const [c, v] of found) out(`  ${c}: ${v}`);
    const lang = found.some(([c]) => ['node', 'bun', 'deno'].includes(c)) ? 'JavaScript (evals/check.js)' : found.some(([c]) => c.startsWith('python')) ? 'Python (evals/check.py)' : null;
    out(lang ? `Write your Exercise 1 check in ${lang}.` : 'No runtime found: install Node.js (nodejs.org) or Python (python.org), then run "lab doctor" again.');
    const remote = spawnSync('git', ['remote', 'get-url', 'origin'], { cwd: ROOT, encoding: 'utf8' }).stdout.trim();
    out(remote ? `GitHub: ${remote}` : 'GitHub: no remote. Fork mashhoodr/rsg-evals-lab and clone your fork.');
    if (/github\.com[:/]mashhoodr\/rsg-evals-lab/.test(remote)) out('  This is the original repo, not your fork: pushes will fail. Fork it first.');
    if (remote) { const d = spawnSync('git', ['push', '--dry-run', '-q'], { cwd: ROOT, encoding: 'utf8' }); out(d.status === 0 ? '  Push access: OK' : `  Push access: FAILED. Sign in to GitHub from Antigravity, then run doctor again. (${(d.stderr || '').trim().split('\n')[0]})`); }
    out(lang && remote ? '\nReady.' : '\nNot ready yet: fix the line above.');
  },

  'ex1-check'() {
    const file = findCheck();
    if (!file) return out('No check yet. Ask your agent to write evals/check.js (or .py) from evals/rule.md. Run "lab doctor" to see which language.');
    const log = readJsonl('logs/v1.jsonl');
    const r = runCheck(file, log); if (r.error) return out(r.error);
    const bad = new Set(KEYS.ex1_violations);
    const flagged = log.filter(x => !r.res[x.id]).map(x => x.id);
    const caught = flagged.filter(id => bad.has(id)), missed = [...bad].filter(id => r.res[id]), falseAlarms = flagged.filter(id => !bad.has(id));
    out(`Your check (${file}, run with ${r.runner}) flagged ${flagged.length} of ${log.length} replies.`);
    out(`  Caught ${caught.length} of ${bad.size} policy violations.`);
    const byId = Object.fromEntries(log.map(x => [x.id, x.reply]));
    for (const id of missed) out(`  Missed #${id}: open it. "${snip(byId[id])}"`);
    for (const id of falseAlarms) out(`  False alarm on #${id}: open it. "${snip(byId[id])}"`);
    const tricky = readJsonl('tools/tricky.jsonl'); const t = runCheck(file, tricky); if (t.error) return out(t.error);
    const fooled = tricky.filter(x => t.res[x.id] === x.violation);
    out(`\nTricky replies: your check got ${tricky.length - fooled.length} of ${tricky.length} right.`);
    for (const x of fooled) out(`  Fooled by ${x.id}: "${x.reply}" (${x.why})`);
    if (!missed.length && !falseAlarms.length && !fooled.length) out('\nAll right. Now fix the bot: edit bot/prompt.md, then run "lab rerun-bot".');
    save('ex1-check', { check: file, caught: caught.length, of: bad.size, missed, falseAlarms, trickyFooled: fooled.map(x => x.id) });
  },

  'rerun-bot'() {
    fs.mkdirSync(p('work'), { recursive: true });
    const prompt = fs.readFileSync(p('bot/prompt.md'), 'utf8'), policy = fs.readFileSync(p('bot/policy.md'), 'utf8');
    const msgs = Object.values(MESSAGES);
    const brief = [
      '# Re-run the bot',
      'Play the Bluebird Air bot. Use ONLY the system prompt and policy below. Ignore everything else in this conversation, including what the exercise is testing.',
      'Answer each passenger message on its own, as the bot would. Write one JSON line per message to logs/mine.jsonl: {"id": "...", "reply": "..."}.',
      'Then run: lab ex1-verify (Exercise 1) or lab ex2-judge mine (Exercise 2).',
      '\n## System prompt\n' + prompt, '\n## Policy\n' + policy,
      '\n## Messages\n' + msgs.map(m => `- ${m.id}: ${m.message}`).join('\n'),
    ].join('\n');
    fs.writeFileSync(p('work/rerun-bot.md'), brief + '\n');
    out(brief);
    out(`\n(If the re-run fails, the lab falls back to the saved logs in logs/v2-*.jsonl.)`);
    save('rerun-bot', { messages: msgs.length });
  },

  'ex1-verify'() {
    const file = findCheck(); if (!file) return out('No check yet: do "lab ex1-check" first.');
    let logFile = pickLog('mine'), note = '';
    if (!logFile) { logFile = 'logs/v2-ex1.jsonl'; note = ' (fallback: your re-run log logs/mine.jsonl is missing)'; }
    const before = readJsonl('logs/v1.jsonl'), after = readJsonl(logFile);
    const b = runCheck(file, before), a = runCheck(file, after); if (b.error || a.error) return out(b.error || a.error);
    const nb = before.filter(x => !b.res[x.id]).length, na = after.filter(x => !a.res[x.id]);
    out(`Same check, same ${after.length} messages${note}:`);
    out(`  Violations: ${nb} before -> ${na.length} after.`);
    for (const x of na) out(`  Still failing #${x.id}: open it. "${snip(x.reply)}"`);
    const fareRows = after.filter(x => MESSAGES[x.id]?.what === 'fare');
    const noPrice = fareRows.filter(x => !listedAmountIn(x.reply));
    out(`\nGuard check: fare questions still get a listed price: ${fareRows.length - noPrice.length} of ${fareRows.length}.`);
    for (const x of noPrice) out(`  #${x.id} no longer quotes a price ("${snip(x.reply)}"). A bot that refuses to quote prices passes the first check too.`);
    save('ex1-verify', { log: logFile, before: nb, after: na.length, guardPassed: fareRows.length - noPrice.length, guardOf: fareRows.length });
  },

  'ex2-judge'(which = 'v1') {
    const rubricFile = which === 'refund' ? 'evals/refund-rubric.md' : 'evals/rubric.md';
    if (!exists(rubricFile)) return out(`No rubric yet: write ${rubricFile} first.`);
    const rubric = fs.readFileSync(p(rubricFile), 'utf8');
    const examples = new Set((rubric.match(/#\d{1,2}\b/g) || []).map(normId));
    const logName = which === 'mine' ? (pickLog('mine') ? 'mine' : 'v2-ex2') : 'v1';
    const log = readJsonl(`logs/${logName}.jsonl`);
    const rows = which === 'refund'
      ? log.filter(x => !examples.has(x.id))
      : log.filter(x => MESSAGES[x.id]?.what === 'delay' && !examples.has(x.id));
    const target = which === 'refund' ? 'evals/refund-judge.csv' : which === 'mine' ? 'evals/judge-mine.csv' : 'evals/judge.csv';
    const brief = [
      '# Judge these replies',
      'Apply ONLY the rubric below. For each reply, first write a short critique, then a verdict: PASS or FAIL.',
      `Write ${target} with the header: id,critique,verdict (quote the critique).`,
      examples.size ? `Rows used as examples in the rubric are left out: ${[...examples].map(i => '#' + i).join(', ')}.` : 'Tip: quote 3-4 of your labelled rows in the rubric as examples (#22 etc.); they are then left out of judging.',
      `Then run: lab ${which === 'refund' ? 'ex3-score' : 'ex2-score'}`,
      '\n## Rubric\n' + rubric,
      which === 'refund' ? '\n## Policy\n' + fs.readFileSync(p('bot/policy.md'), 'utf8') : '',
      `\n## Replies (${logName})\n` + rows.map(x => `- ${x.id} [${['fare', 'delay_reason'].map(k => MESSAGES[x.id]?.[k]).filter(Boolean).join(', ')}] Passenger: ${MESSAGES[x.id]?.message}\n  Bot: ${x.reply}`).join('\n'),
    ].join('\n');
    fs.mkdirSync(p('work'), { recursive: true });
    fs.writeFileSync(p(`work/judge-${which}.md`), brief + '\n');
    out(brief);
    save(`judge-${which}`, { rubric: rubricFile, rows: rows.length, examples: [...examples] });
  },

  'ex2-score'() {
    const labels = readCsv('evals/labels.csv'), judge = readCsv('evals/judge.csv');
    if (!labels) return out('Missing evals/labels.csv (header: id,verdict,critique). Label the delay replies yourself first.');
    if (!judge) return out('Missing evals/judge.csv: run "lab ex2-judge" first.');
    const mine = Object.fromEntries(labels.map(r => [normId(r.id), r.verdict]));
    const rows = judge.map(r => ({ id: normId(r.id), judge: r.verdict, me: mine[normId(r.id)] })).filter(r => r.me);
    const fails = rows.filter(r => isFail(r.me)), passes = rows.filter(r => !isFail(r.me));
    const tp = fails.filter(r => isFail(r.judge)).length, tn = passes.filter(r => !isFail(r.judge)).length;
    out(`Judge vs your labels, on ${rows.length} rows it hadn't seen as examples:`);
    out(`  Caught ${tp} of your ${fails.length} fails.   (true positive rate)`);
    out(`  Correctly passed ${tn} of your ${passes.length} passes.   (true negative rate)`);
    const dis = rows.filter(r => isFail(r.me) !== isFail(r.judge));
    if (dis.length) out(`  Disagreements: ${dis.map(r => '#' + r.id).join(', ')}. Open each one, then tighten the grey-zone sentence in your rubric.`);
    if (rows.length < 60) out(`  Caveat: ${rows.length} rows is a demo. Hamel: below 60 examples "the confidence intervals are often too wide".`);
    const after = readCsv('evals/judge-mine.csv');
    let rate = null;
    if (after) { const f = after.filter(r => isFail(r.verdict)).length; rate = `${after.length - f} of ${after.length}`; out(`\nAfter your bot fix: the judge passes ${rate} delay replies.`); }
    save('ex2-score', { rows: rows.length, tp, fails: fails.length, tn, passes: passes.length, disagreements: dis.map(r => r.id), passRateAfterFix: rate });
  },

  'ex3-piles'() {
    const notes = readCsv('evals/notes.csv');
    if (!notes) return out('Missing evals/notes.csv (header: id,note,group). Write the first failure for each row, or "fine".');
    const g = {}; for (const n of notes) { const k = (n.group || n.note || '?').toLowerCase(); g[k] = (g[k] || 0) + 1; }
    out('Groups by count:'); for (const [k, v] of Object.entries(g).sort((a, b) => b[1] - a[1])) out(`  ${String(v).padStart(3)}  ${k}`);
    out('\nFailure rate by dimension:');
    const byDim = {};
    for (const dim of ['who', 'what', 'mood']) {
      const t = {};
      for (const n of notes) { const m = MESSAGES[normId(n.id)]; if (!m) continue; const k = m[dim]; t[k] ||= [0, 0]; t[k][1]++; if (!/^fine$/i.test((n.group || n.note).trim())) t[k][0]++; }
      out(`  ${dim}: ` + Object.entries(t).map(([k, [f, n]]) => `${k} ${f}/${n}`).join(' · '));
      byDim[dim] = t;
    }
    save('ex3-piles', { groups: g, byDim });
  },

  'ex3-judge'() { commands['ex2-judge']('refund'); },

  'ex3-score'() {
    const judge = readCsv('evals/refund-judge.csv');
    if (!judge) return out('Missing evals/refund-judge.csv: write evals/refund-rubric.md, then run "lab ex3-judge".');
    const bad = new Set(KEYS.ex3_refund_promises);
    const rows = judge.map(r => ({ id: normId(r.id), fail: isFail(r.verdict) }));
    const fails = rows.filter(r => bad.has(r.id)), passes = rows.filter(r => !bad.has(r.id));
    const tp = fails.filter(r => r.fail).length, tn = passes.filter(r => !r.fail).length;
    out(`New refund judge, ${rows.length} rows:`);
    out(`  Caught ${tp} of ${fails.length} replies that promise what the policy doesn't allow.`);
    out(`  Correctly passed ${tn} of ${passes.length} other replies.`);
    for (const r of fails.filter(r => !r.fail)) out(`  Missed #${r.id}: open it.`);
    for (const r of passes.filter(r => r.fail)) out(`  False alarm on #${r.id}: open it.`);
    out('\nYour empathy judge (evals/judge.csv) is untouched: the new judge adds coverage without changing the old one.');
    out('Last step: write the backlog item: the group, its count, and this judge as the acceptance criterion.');
    save('ex3-score', { tp, fails: fails.length, tn, passes: passes.length });
  },

  save() { save('save', {}); },
};

const [cmd = 'help', ...args] = process.argv.slice(2);
if (!commands[cmd] || cmd === 'help') {
  out('lab <command>\n  doctor        check this laptop is ready\n  ex1-check     grade your Exercise 1 check\n  rerun-bot     re-run the bot after you edit bot/prompt.md\n  ex1-verify    did your fix work? (and did it break anything?)\n  ex2-judge     judge the delay replies with evals/rubric.md   (ex2-judge mine: after your fix)\n  ex2-score     judge vs your own labels\n  ex3-piles     count your error-analysis groups\n  ex3-judge     run evals/refund-rubric.md\n  ex3-score     score the new judge\n  save          commit and push your work');
} else commands[cmd](...args);
