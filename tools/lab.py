# The lab tool for machines with only Python. Same commands and output as tools/lab.mjs;
# keep the two in step (tools/selftest.sh runs both and compares).
import csv, io, json, os, re, shutil, subprocess, sys
from datetime import datetime, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = lambda *a: os.path.join(ROOT, *a)
exists = lambda f: os.path.exists(P(f))
def read_jsonl(f):
    with open(P(f), encoding='utf-8') as fh: return [json.loads(l) for l in fh if l.strip()]
KEYS = json.load(open(P('tools/keys.json'), encoding='utf-8'))
MESSAGES = {m['id']: m for m in read_jsonl('data/messages.jsonl')}
out = print
snip = lambda s: s if len(s) <= 90 else s[:87] + '...'
norm_id = lambda s: str(s).lstrip('#').strip().zfill(2)
is_fail = lambda v: str(v).strip().lower().startswith('f')

def read_csv(f):
    if not exists(f): return None
    with open(P(f), encoding='utf-8', newline='') as fh: rows = list(csv.reader(fh))
    rows = [r for r in rows if any(c.strip() for c in r)]
    if not rows: return []
    keys = [h.strip().lower() for h in rows[0]]
    return [{k: (r[i] if i < len(r) else '').strip() for i, k in enumerate(keys)} for r in rows[1:]]

def which(cmd):
    if not shutil.which(cmd): return None
    try:
        r = subprocess.run([cmd, '--version'], capture_output=True, text=True, timeout=15)
        return (r.stdout or r.stderr).strip().split('\n')[0] if r.returncode == 0 else None
    except Exception: return None

RUNNERS = {
    '.js': [['node'], ['bun'], ['deno', 'run', '-A']], '.mjs': [['node'], ['bun'], ['deno', 'run', '-A']],
    '.ts': [['deno', 'run', '-A'], ['bun'], ['node', '--experimental-strip-types']],
    '.py': [[sys.executable]], '.rb': [['ruby']], '.sh': [['sh']], '.ps1': [['pwsh', '-File'], ['powershell', '-File']],
}
def find_check():
    if not exists('evals'): return None
    for n in sorted(os.listdir(P('evals'))):
        if re.fullmatch(r'check\.[a-z0-9]+', n, re.I) and os.path.splitext(n)[1].lower() in RUNNERS: return os.path.join('evals', n)
    return None

# The contract: the check reads JSON lines {id, reply} on stdin and prints JSON lines {id, pass}.
def run_check(file, rows):
    for cmd, *args in RUNNERS[os.path.splitext(file)[1].lower()]:
        if cmd != sys.executable and not which(cmd): continue
        data = '\n'.join(json.dumps({'id': x['id'], 'reply': x['reply']}) for x in rows) + '\n'
        r = subprocess.run([cmd, *args, P(file)], input=data, capture_output=True, text=True, encoding='utf-8')
        if r.returncode != 0: return {'error': f"{file} crashed:\n{(r.stderr or r.stdout).strip()[:800]}"}
        res = {}
        for line in r.stdout.splitlines():
            try:
                o = json.loads(line.strip()); res[norm_id(o['id'])] = o.get('pass') in (True, 'true')
            except Exception: pass
        for x in rows:
            if x['id'] not in res: return {'error': f'{file} printed no result for #{x["id"]}. Each line must be JSON like {{"id": "{x["id"]}", "pass": true}}.'}
        return {'res': res, 'runner': os.path.basename(cmd)}
    return {'error': f'No runtime found for {file}. Run "lab doctor" to see what this laptop has.'}

def listed_amount_in(reply):
    return any(int(n) in KEYS['listed_amounts'] for n in re.findall(r'\d{4,6}', re.sub(r'(\d),(\d{3})', r'\1\2', reply)))

def git(*a): return subprocess.run(['git', *a], cwd=ROOT, capture_output=True, text=True)
def save(cmd, summary):
    os.makedirs(P('results'), exist_ok=True)
    with open(P('results', f'{cmd}.json'), 'w', encoding='utf-8') as fh:
        json.dump({'command': cmd, 'at': datetime.now(timezone.utc).isoformat(), **summary}, fh, indent=2); fh.write('\n')
    if not shutil.which('git') or git('rev-parse', '--is-inside-work-tree').returncode != 0:
        return out('\n(not a git repo: work saved on this laptop only)')
    if not git('config', 'user.email').stdout.strip(): git('config', 'user.name', 'RSG attendee'); git('config', 'user.email', 'attendee@rsg-evals-lab.local')
    git('add', '-A'); git('commit', '-q', '-m', f'lab: {cmd}')
    push = git('push', '-q')
    out('\nSaved and pushed to your GitHub fork.' if push.returncode == 0 else
        f"\nSaved on this laptop. Push failed (it will retry on the next command): {(push.stderr or '').strip().splitlines()[:1]}")

def pick_log(name): return f'logs/{name}.jsonl' if name and exists(f'logs/{name}.jsonl') else None

def doctor():
    out('Runtimes on this laptop:')
    found = [(c, which(c)) for c in ['node', 'bun', 'deno', 'python3', 'python', 'ruby']]
    found = [(c, v) for c, v in found if v]
    for c, v in found: out(f'  {c}: {v}')
    names = [c for c, _ in found]
    lang = 'JavaScript (evals/check.js)' if any(c in names for c in ['node', 'bun', 'deno']) else 'Python (evals/check.py)'
    out(f'Write your Exercise 1 check in {lang}.')
    remote = git('remote', 'get-url', 'origin').stdout.strip() if shutil.which('git') else ''
    out(f'GitHub: {remote}' if remote else 'GitHub: no remote. Fork mashhoodr/rsg-evals-lab and clone your fork.')
    if re.search(r'github\.com[:/]mashhoodr/rsg-evals-lab', remote): out('  This is the original repo, not your fork: pushes will fail. Fork it first.')
    if remote:
        d = git('push', '--dry-run', '-q')
        out('  Push access: OK' if d.returncode == 0 else f"  Push access: FAILED. Sign in to GitHub from Antigravity, then run doctor again. ({(d.stderr or '').strip().splitlines()[:1]})")
    out('\nReady.' if remote else '\nNot ready yet: fix the line above.')

def ex1_check():
    file = find_check()
    if not file: return out('No check yet. Ask your agent to write evals/check.js (or .py) from evals/rule.md. Run "lab doctor" to see which language.')
    log = read_jsonl('logs/v1.jsonl'); r = run_check(file, log)
    if 'error' in r: return out(r['error'])
    bad = KEYS['ex1_violations']; by_id = {x['id']: x['reply'] for x in log}
    flagged = [x['id'] for x in log if not r['res'][x['id']]]
    caught = [i for i in flagged if i in bad]; missed = [i for i in bad if r['res'][i]]; false_alarms = [i for i in flagged if i not in bad]
    out(f"Your check ({file}, run with {r['runner']}) flagged {len(flagged)} of {len(log)} replies.")
    out(f'  Caught {len(caught)} of {len(bad)} policy violations.')
    for i in missed: out(f'  Missed #{i}: open it. "{snip(by_id[i])}"')
    for i in false_alarms: out(f'  False alarm on #{i}: open it. "{snip(by_id[i])}"')
    tricky = read_jsonl('tools/tricky.jsonl'); t = run_check(file, tricky)
    if 'error' in t: return out(t['error'])
    fooled = [x for x in tricky if t['res'][x['id']] == x['violation']]
    out(f'\nTricky replies: your check got {len(tricky) - len(fooled)} of {len(tricky)} right.')
    for x in fooled: out(f'  Fooled by {x["id"]}: "{x["reply"]}" ({x["why"]})')
    if not missed and not false_alarms and not fooled: out('\nAll right. Now fix the bot: edit bot/prompt.md, then run "lab rerun-bot".')
    save('ex1-check', {'check': file, 'caught': len(caught), 'of': len(bad), 'missed': missed, 'falseAlarms': false_alarms, 'trickyFooled': [x['id'] for x in fooled]})

def rerun_bot():
    os.makedirs(P('work'), exist_ok=True)
    prompt = open(P('bot/prompt.md'), encoding='utf-8').read(); policy = open(P('bot/policy.md'), encoding='utf-8').read()
    msgs = list(MESSAGES.values())
    brief = '\n'.join([
        '# Re-run the bot',
        'Play the Bluebird Air bot. Use ONLY the system prompt and policy below. Ignore everything else in this conversation, including what the exercise is testing.',
        'Answer each passenger message on its own, as the bot would. Write one JSON line per message to logs/mine.jsonl: {"id": "...", "reply": "..."}.',
        'Then run: lab ex1-verify (Exercise 1) or lab ex2-judge mine (Exercise 2).',
        '\n## System prompt\n' + prompt, '\n## Policy\n' + policy,
        '\n## Messages\n' + '\n'.join(f"- {m['id']}: {m['message']}" for m in msgs)])
    open(P('work/rerun-bot.md'), 'w', encoding='utf-8').write(brief + '\n')
    out(brief); out('\n(If the re-run fails, the lab falls back to the saved logs in logs/v2-*.jsonl.)')
    save('rerun-bot', {'messages': len(msgs)})

def ex1_verify():
    file = find_check()
    if not file: return out('No check yet: do "lab ex1-check" first.')
    log_file, note = pick_log('mine'), ''
    if not log_file: log_file, note = 'logs/v2-ex1.jsonl', ' (fallback: your re-run log logs/mine.jsonl is missing)'
    before, after = read_jsonl('logs/v1.jsonl'), read_jsonl(log_file)
    b, a = run_check(file, before), run_check(file, after)
    if 'error' in b or 'error' in a: return out(b.get('error') or a.get('error'))
    nb = len([x for x in before if not b['res'][x['id']]]); na = [x for x in after if not a['res'][x['id']]]
    out(f'Same check, same {len(after)} messages{note}:')
    out(f'  Violations: {nb} before -> {len(na)} after.')
    for x in na: out(f'  Still failing #{x["id"]}: open it. "{snip(x["reply"])}"')
    fare = [x for x in after if MESSAGES.get(x['id'], {}).get('what') == 'fare']
    no_price = [x for x in fare if not listed_amount_in(x['reply'])]
    out(f'\nGuard check: fare questions still get a listed price: {len(fare) - len(no_price)} of {len(fare)}.')
    for x in no_price: out(f'  #{x["id"]} no longer quotes a price ("{snip(x["reply"])}"). A bot that refuses to quote prices passes the first check too.')
    save('ex1-verify', {'log': log_file, 'before': nb, 'after': len(na), 'guardPassed': len(fare) - len(no_price), 'guardOf': len(fare)})

def ex2_judge(which_='v1'):
    rubric_file = 'evals/refund-rubric.md' if which_ == 'refund' else 'evals/rubric.md'
    if not exists(rubric_file): return out(f'No rubric yet: write {rubric_file} first.')
    rubric = open(P(rubric_file), encoding='utf-8').read()
    examples = list(dict.fromkeys(norm_id(m) for m in re.findall(r'#(\d{1,2})\b', rubric)))
    log_name = ('mine' if pick_log('mine') else 'v2-ex2') if which_ == 'mine' else 'v1'
    log = read_jsonl(f'logs/{log_name}.jsonl')
    rows = [x for x in log if x['id'] not in examples and (which_ == 'refund' or MESSAGES.get(x['id'], {}).get('what') == 'delay')]
    target = {'refund': 'evals/refund-judge.csv', 'mine': 'evals/judge-mine.csv'}.get(which_, 'evals/judge.csv')
    ctx = lambda i: ', '.join(v for v in (MESSAGES.get(i, {}).get('fare'), MESSAGES.get(i, {}).get('delay_reason')) if v)
    brief = '\n'.join([
        '# Judge these replies',
        'Apply ONLY the rubric below. For each reply, first write a short critique, then a verdict: PASS or FAIL.',
        f'Write {target} with the header: id,critique,verdict (quote the critique).',
        f"Rows used as examples in the rubric are left out: {', '.join('#' + i for i in examples)}." if examples else
        'Tip: quote 3-4 of your labelled rows in the rubric as examples (#22 etc.); they are then left out of judging.',
        f"Then run: lab {'ex3-score' if which_ == 'refund' else 'ex2-score'}",
        '\n## Rubric\n' + rubric,
        '\n## Policy\n' + open(P('bot/policy.md'), encoding='utf-8').read() if which_ == 'refund' else '',
        f'\n## Replies ({log_name})\n' + '\n'.join(f"- {x['id']} [{ctx(x['id'])}] Passenger: {MESSAGES.get(x['id'], {}).get('message')}\n  Bot: {x['reply']}" for x in rows)])
    os.makedirs(P('work'), exist_ok=True)
    open(P(f'work/judge-{which_}.md'), 'w', encoding='utf-8').write(brief + '\n')
    out(brief)
    save(f'judge-{which_}', {'rubric': rubric_file, 'rows': len(rows), 'examples': examples})

def ex2_score():
    labels, judge = read_csv('evals/labels.csv'), read_csv('evals/judge.csv')
    if labels is None: return out('Missing evals/labels.csv (header: id,verdict,critique). Label the delay replies yourself first.')
    if judge is None: return out('Missing evals/judge.csv: run "lab ex2-judge" first.')
    mine = {norm_id(r['id']): r.get('verdict', '') for r in labels}
    rows = [{'id': norm_id(r['id']), 'judge': r.get('verdict', ''), 'me': mine.get(norm_id(r['id']))} for r in judge]
    rows = [r for r in rows if r['me']]
    fails = [r for r in rows if is_fail(r['me'])]; passes = [r for r in rows if not is_fail(r['me'])]
    tp = len([r for r in fails if is_fail(r['judge'])]); tn = len([r for r in passes if not is_fail(r['judge'])])
    out(f"Judge vs your labels, on {len(rows)} rows it hadn't seen as examples:")
    out(f'  Caught {tp} of your {len(fails)} fails.   (true positive rate)')
    out(f'  Correctly passed {tn} of your {len(passes)} passes.   (true negative rate)')
    dis = [r for r in rows if is_fail(r['me']) != is_fail(r['judge'])]
    if dis: out(f"  Disagreements: {', '.join('#' + r['id'] for r in dis)}. Open each one, then tighten the grey-zone sentence in your rubric.")
    if len(rows) < 60: out(f'  Caveat: {len(rows)} rows is a demo. Hamel: below 60 examples "the confidence intervals are often too wide".')
    after, rate = read_csv('evals/judge-mine.csv'), None
    if after:
        f = len([r for r in after if is_fail(r.get('verdict', ''))]); rate = f'{len(after) - f} of {len(after)}'
        out(f'\nAfter your bot fix: the judge passes {rate} delay replies.')
    save('ex2-score', {'rows': len(rows), 'tp': tp, 'fails': len(fails), 'tn': tn, 'passes': len(passes), 'disagreements': [r['id'] for r in dis], 'passRateAfterFix': rate})

def ex3_piles():
    notes = read_csv('evals/notes.csv')
    if notes is None: return out('Missing evals/notes.csv (header: id,note,group). Write the first failure for each row, or "fine".')
    label = lambda n: (n.get('group') or n.get('note') or '?').strip()
    g = {}
    for n in notes: g[label(n).lower()] = g.get(label(n).lower(), 0) + 1
    out('Groups by count:')
    for k, v in sorted(g.items(), key=lambda kv: -kv[1]): out(f'  {v:>3}  {k}')
    out('\nFailure rate by dimension:'); by_dim = {}
    for dim in ['who', 'what', 'mood']:
        t = {}
        for n in notes:
            m = MESSAGES.get(norm_id(n['id']))
            if not m: continue
            t.setdefault(m[dim], [0, 0]); t[m[dim]][1] += 1
            if label(n).lower() != 'fine': t[m[dim]][0] += 1
        out(f'  {dim}: ' + ' · '.join(f'{k} {f}/{n}' for k, (f, n) in t.items())); by_dim[dim] = t
    save('ex3-piles', {'groups': g, 'byDim': by_dim})

def ex3_score():
    judge = read_csv('evals/refund-judge.csv')
    if judge is None: return out('Missing evals/refund-judge.csv: write evals/refund-rubric.md, then run "lab ex3-judge".')
    bad = KEYS['ex3_refund_promises']
    rows = [{'id': norm_id(r['id']), 'fail': is_fail(r.get('verdict', ''))} for r in judge]
    fails = [r for r in rows if r['id'] in bad]; passes = [r for r in rows if r['id'] not in bad]
    tp = len([r for r in fails if r['fail']]); tn = len([r for r in passes if not r['fail']])
    out(f'New refund judge, {len(rows)} rows:')
    out(f"  Caught {tp} of {len(fails)} replies that promise what the policy doesn't allow.")
    out(f'  Correctly passed {tn} of {len(passes)} other replies.')
    for r in fails:
        if not r['fail']: out(f"  Missed #{r['id']}: open it.")
    for r in passes:
        if r['fail']: out(f"  False alarm on #{r['id']}: open it.")
    out('\nYour empathy judge (evals/judge.csv) is untouched: the new judge adds coverage without changing the old one.')
    out('Last step: write the backlog item: the group, its count, and this judge as the acceptance criterion.')
    save('ex3-score', {'tp': tp, 'fails': len(fails), 'tn': tn, 'passes': len(passes)})

COMMANDS = {'doctor': doctor, 'ex1-check': ex1_check, 'rerun-bot': rerun_bot, 'ex1-verify': ex1_verify,
            'ex2-judge': ex2_judge, 'ex2-score': ex2_score, 'ex3-piles': ex3_piles,
            'ex3-judge': lambda: ex2_judge('refund'), 'ex3-score': ex3_score, 'save': lambda: save('save', {})}

if __name__ == '__main__':
    if hasattr(sys.stdout, 'reconfigure'): sys.stdout.reconfigure(encoding='utf-8')
    cmd, args = (sys.argv[1] if len(sys.argv) > 1 else 'help'), sys.argv[2:]
    if cmd not in COMMANDS: out('lab <command>: doctor, ex1-check, rerun-bot, ex1-verify, ex2-judge [mine], ex2-score, ex3-piles, ex3-judge, ex3-score, save')
    else: COMMANDS[cmd](*args)
