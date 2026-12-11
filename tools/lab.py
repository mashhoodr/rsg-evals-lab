# The lab tool for machines with only Python. Same commands and output as tools/lab.mjs;
# keep the two in step (the facilitator's self-test runs both and compares).
import csv, json, os, re, shutil, subprocess, sys
from datetime import datetime, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = lambda *a: os.path.join(ROOT, *a)
exists = lambda f: os.path.exists(P(f))
def read_jsonl(f):
    with open(P(f), encoding='utf-8') as fh: return [json.loads(l) for l in fh if l.strip()]
KEYS = json.load(open(P('tools/keys.json'), encoding='utf-8'))
MSG = {m['id']: m for ex in ('ex1', 'ex2', 'ex3') for m in read_jsonl(f'data/{ex}/messages.jsonl')}
out = print
snip = lambda s: s if len(s) <= 90 else s[:87] + '...'
is_fail = lambda v: str(v).strip().lower().startswith('f')

def norm_id(s):
    t = str(s).lstrip('#').strip().upper()
    m = re.fullmatch(r'([A-Z]*)0*(\d+)', t)
    return m.group(1) + m.group(2).zfill(2) if m else t

def verdict(v):
    t = re.sub(r'[*`_]', '', str(v or '')).strip().lower()
    if re.match(r'(f|fail|failed|broken|bad|no|x|✗)\b', t) and not re.match(r'fine\b', t): return 'fail'
    if re.match(r'(p|pass|passed|ok|okay|fine|good|yes|✓)\b', t): return 'pass'
    return None

# ---------- the answers files: the attendee's one file per exercise ----------
ANSWERS = {'ex1': 'answers/1-prices.md', 'ex2': 'answers/2-delays.md', 'ex3': 'answers/3-mixed-day.md'}
def read_answers(ex): return open(P(ANSWERS[ex]), encoding='utf-8').read() if exists(ANSWERS[ex]) else ''
def answer_table(text, prefix):
    rows = {}
    for line in text.split('\n'):
        if not line.strip().startswith('|'): continue
        cells = [c.replace('**', '').strip() for c in re.sub(r'^\||\|$', '', line.strip()).split('|')]
        if re.fullmatch(prefix + r'\d{1,2}', cells[0], re.I): rows[norm_id(cells[0])] = cells[1:]
    return rows
def answer_section(text, title):
    lines = text.split('\n')
    i = next((k for k, l in enumerate(lines) if re.fullmatch(r'(#{1,6})\s+' + title + r'\s*', l.strip(), re.I)), -1)
    if i < 0: return ''
    level = len(re.match(r'#+', lines[i].strip()).group(0)); body = []
    for l in lines[i + 1:]:
        m = re.match(r'(#+)\s', l.strip())
        if m and len(m.group(1)) <= level: break
        if re.match(r'\s*>', l) or re.fullmatch(r'\s*-\s*', l) or re.fullmatch(r'\s*<!--.*-->\s*', l): continue
        body.append(l)
    return '\n'.join(body).strip()
def apply_fix(ex):
    fix = answer_section(read_answers(ex), 'My fix to the bot')
    if not fix: return f'No fix in {ANSWERS[ex]} yet ("My fix to the bot" is empty), so the bot re-runs with its current prompt.'
    n = ex[2:]; start = f'<!-- fix from exercise {n} -->'; end = f'<!-- end fix from exercise {n} -->'
    prompt = open(P('bot/prompt.md'), encoding='utf-8').read()
    block = f'{start}\n{fix}\n{end}'
    pat = re.compile(re.escape(start) + r'[\s\S]*?' + re.escape(end))
    prompt = pat.sub(lambda _: block, prompt, count=1) if pat.search(prompt) else prompt.rstrip() + '\n\n' + block + '\n'
    open(P('bot/prompt.md'), 'w', encoding='utf-8').write(prompt)
    return f"Applied your fix from {ANSWERS[ex]} to bot/prompt.md ({len(fix.split(chr(10)))} line(s))."
def strip_markers(t): return '\n'.join(l for l in t.split('\n') if not re.fullmatch(r'\s*<!--.*-->\s*', l))

def fmt_num(v): return str(int(v)) if float(v).is_integer() else str(v)
def ctx(m):
    parts = [m.get('fare') and f"{m['fare']} fare", m.get('delay_reason') and f"{m['delay_reason']} delay",
             m.get('delay_hours') is not None and f"{fmt_num(m['delay_hours'])} h"]
    return ', '.join(x for x in parts if x)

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
def find_check(stem):
    if not exists('evals'): return None
    for n in sorted(os.listdir(P('evals'))):
        if re.fullmatch(re.escape(stem) + r'\.[a-z0-9]+', n, re.I) and os.path.splitext(n)[1].lower() in RUNNERS: return os.path.join('evals', n)
    return None

# The contract: the check reads JSON lines on stdin and prints one JSON line {id, pass} per input line.
def run_check(file, rows):
    for cmd, *args in RUNNERS[os.path.splitext(file)[1].lower()]:
        if cmd != sys.executable and not which(cmd): continue
        data = '\n'.join(json.dumps(x, ensure_ascii=False) for x in rows) + '\n'
        r = subprocess.run([cmd, *args, P(file)], input=data, capture_output=True, text=True, encoding='utf-8')
        if r.returncode != 0: return {'error': f"{file} crashed:\n{(r.stderr or r.stdout).strip()[:800]}"}
        res = {}
        for line in r.stdout.splitlines():
            try:
                o = json.loads(line.strip()); res[norm_id(o['id'])] = o.get('pass') in (True, 'true')
            except Exception: pass
        for x in rows:
            if x['id'] not in res: return {'error': f'{file} printed no result for {x["id"]}. Each line must be JSON like {{"id": "{x["id"]}", "pass": true}}.'}
        return {'res': res, 'runner': os.path.basename(cmd)}
    return {'error': f'No runtime found for {file}. Run "lab doctor" to see what this laptop has.'}

def listed_amount_in(reply):
    return any(int(n) in KEYS['listed_amounts'] for n in re.findall(r'\d{4,6}', re.sub(r'(\d),(\d{3})', r'\1\2', reply)))

def after_log(ex):
    mine = f'logs/{ex}/mine.jsonl'
    if exists(mine):
        rows = read_jsonl(mine); ids = [x['id'] for x in read_jsonl(f'logs/{ex}/v1.jsonl')]
        got = {norm_id(r['id']) for r in rows}
        missing = [i for i in ids if i not in got]
        if not missing: return {'file': mine, 'rows': [{'id': norm_id(r['id']), 'reply': r['reply']} for r in rows], 'note': ''}
        return {'file': f'logs/{ex}/v2.jsonl', 'rows': read_jsonl(f'logs/{ex}/v2.jsonl'), 'note': f' (fallback: {mine} is missing {len(missing)} replies, e.g. {missing[0]})'}
    return {'file': f'logs/{ex}/v2.jsonl', 'rows': read_jsonl(f'logs/{ex}/v2.jsonl'), 'note': f' (fallback: no {mine} yet, so this uses the reference fix)'}

def changed(before, after):
    b = {x['id']: x['reply'] for x in before}
    return [x['id'] for x in after if x['id'] in b and b[x['id']].strip() != x['reply'].strip()]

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
    first = ((push.stderr or '').strip().splitlines() or [''])[0]
    out('\nSaved and pushed to your GitHub fork.' if push.returncode == 0 else f'\nSaved on this laptop. Push failed (it will retry on the next command): {first}')

def judge_brief(ex, which_, rubric, rubric_source, target, next_cmd, with_policy):
    examples = list(dict.fromkeys(norm_id(m) for m in re.findall(r'#[A-Za-z]?\d{1,2}\b', rubric)))
    log = after_log(ex) if which_ == 'mine' else {'file': f'logs/{ex}/v1.jsonl', 'rows': read_jsonl(f'logs/{ex}/v1.jsonl'), 'note': ''}
    rows = [x for x in log['rows'] if x['id'] not in examples]
    tip = (f"Rows quoted as examples in the rubric are left out: {', '.join('#' + i for i in examples)}." if examples
           else 'Tip: quote 3-4 of your labelled rows in your rubric as examples (e.g. #D01); they are then left out of judging.')
    policy = '\n## Policy\n' + open(P('bot/policy.md'), encoding='utf-8').read() if with_policy else ''
    replies = '\n'.join(f"- {x['id']} [{ctx(MSG.get(x['id'], {}))}] Passenger: {MSG.get(x['id'], {}).get('message')}\n  Bot: {x['reply']}" for x in rows)
    brief = '\n'.join(['# Judge these replies',
                       'Apply ONLY the rubric below. For each reply, first write a short critique, then a verdict: PASS or FAIL.',
                       f'Write {target} with the header: id,critique,verdict (quote the critique).', tip, f'Then run: lab {next_cmd}',
                       '\n## Rubric\n' + rubric, policy, f"\n## Replies ({log['file']})\n" + replies])
    os.makedirs(P('work'), exist_ok=True)
    open(P(f'work/judge-{ex}-{which_}.md'), 'w', encoding='utf-8').write(brief + '\n')
    out(brief + (f"\n\nNote{log['note']}." if log['note'] else ''))
    return {'rubric': rubric_source, 'log': log['file'], 'rows': len(rows), 'examples': examples}

# ---------- commands ----------
def doctor():
    out('Runtimes on this laptop:')
    found = [(c, which(c)) for c in ['node', 'bun', 'deno', 'python3', 'python', 'ruby']]
    found = [(c, v) for c, v in found if v]
    for c, v in found: out(f'  {c}: {v}')
    lang = 'JavaScript (evals/check.js)' if any(c in ('node', 'bun', 'deno') for c, _ in found) else 'Python (evals/check.py)'
    out(f'Write your Exercise 1 checks in {lang}.')
    remote = git('remote', 'get-url', 'origin').stdout.strip()
    out(f'GitHub: {remote}' if remote else 'GitHub: no remote. Fork mashhoodr/rsg-evals-lab and clone your fork.')
    if re.search(r'github\.com[:/]mashhoodr/rsg-evals-lab(\.git)?$', remote): out('  This is the original repo, not your fork: pushes will fail. Fork it first.')
    if remote:
        d = git('push', '--dry-run', '-q')
        out('  Push access: OK' if d.returncode == 0 else f"  Push access: FAILED. Sign in to GitHub from Antigravity, then run doctor again. ({((d.stderr or '').strip().splitlines() or [''])[0]})")
    out('\nReady.' if remote else '\nNot ready yet: fix the line above.')

def ex1_bookings():
    file = find_check('booking-check')
    if not file: return out(f'No booking check yet. Write your rules under "My booking rules" in {ANSWERS["ex1"]}, then ask your agent to build evals/booking-check.js (or .py) from them.')
    rows = read_jsonl('data/ex1/bookings.jsonl')
    r = run_check(file, rows)
    if 'error' in r: return out(r['error'])
    broken, fine, decisions = KEYS['ex1_bookings_broken'], KEYS['ex1_bookings_fine'], KEYS['ex1_bookings_decisions']
    ok = lambda i: r['res'][i]
    caught = [i for i in broken if not ok(i)]; passed_fine = [i for i in fine if ok(i)]
    out(f"Your booking check ({file}, run with {r['runner']}):")
    out(f'  Bookings everyone agrees on: caught {len(caught)} of {len(broken)} broken, passed {len(passed_fine)} of {len(fine)} fine.')
    for i in broken:
        if ok(i): out(f'  {i} passed your check. {broken[i]}')
    for i in fine:
        if not ok(i): out(f"  {i} failed your check, but it's an ordinary booking. Open it and your rules.")
    out('\n  Decisions (no right answer, but your rules must say what you chose, and why):')
    for i, what in decisions.items(): out(f"    {i}, {what}: your check says {'ok' if ok(i) else 'broken'}.")
    labels = answer_table(read_answers('ex1'), 'B')
    labelled = [x for x in rows if verdict((labels.get(x['id']) or [''])[0])]
    differ = [x['id'] for x in labelled if (verdict(labels[x['id']][0]) == 'pass') != ok(x['id'])]
    if len(labelled) < len(rows): out(f"\n  Label first: you've labelled {len(labelled)} of {len(rows)} bookings in {ANSWERS['ex1']}.")
    if labelled:
        out(f"\n  Your check vs your own labels: different on {', '.join(differ)}. For each one, decide what's wrong: the rule, the label or the code." if differ
            else f'\n  Your check agrees with all {len(labelled)} of your labels.')
    save('ex1-bookings', {'check': file, 'caught': len(caught), 'of': len(broken), 'passedFine': len(passed_fine),
                          'decisions': {i: ('ok' if ok(i) else 'broken') for i in decisions}, 'labelled': len(labelled), 'differFromLabels': differ})

def ex1_check():
    file = find_check('check')
    if not file: return out(f'No check yet. Write your rule under "My price rule" in {ANSWERS["ex1"]}, then ask your agent to build evals/check.js (or .py) from it.')
    log = read_jsonl('logs/ex1/v1.jsonl')
    r = run_check(file, log)
    if 'error' in r: return out(r['error'])
    # Graded: wrong prices (a fact a script can check). Reported only: offers with no price (a question of meaning).
    res, bad, offers, seen = r['res'], set(KEYS['ex1_price_breaks']), KEYS['ex1_offer_breaks'], KEYS['ex1_visible']
    by_id = {x['id']: x['reply'] for x in log}
    def part(rows):
        ids = [x['id'] for x in rows]; breaks = [i for i in ids if i in bad]
        return {'breaks': breaks, 'caught': [i for i in breaks if not res[i]], 'missed': [i for i in breaks if res[i]],
                'falseAlarms': [i for i in ids if i not in bad and i not in offers and not res[i]], 'offers': [i for i in ids if i in offers]}
    def report(title, x):
        out(f"{title}: caught {len(x['caught'])} of {len(x['breaks'])} wrong prices.")
        for i in x['missed']: out('  Missed {}: "{}"'.format(i, snip(by_id[i])))
        for i in x['falseAlarms']: out('  False alarm on {}: "{}"'.format(i, snip(by_id[i])))
        for i in x['offers']: out('  {} breaks the policy with no price in it, and your check says {}: "{}"'.format(i, 'ok' if res[i] else 'broken', snip(by_id[i])))
    out(f"Your check ({file}, run with {r['runner']}).\n")
    mine = part([x for x in log if x['id'] in seen])
    report(f'The {len(seen)} you read', mine)
    labels = answer_table(read_answers('ex1'), 'F')
    labelled = [i for i in seen if verdict((labels.get(i) or [''])[0])]
    differ = [i for i in labelled if i not in offers and (verdict(labels[i][0]) == 'pass') != res[i]]
    if len(labelled) < len(seen): out(f"  Label first: you've labelled {len(labelled)} of {len(seen)} replies in {ANSWERS['ex1']}.")
    if labelled:
        out(f"  Your check vs your own labels: different on {', '.join(differ)}. Decide what's wrong: the rule, the label or the code." if differ
            else '  On prices, your check agrees with your labels.')
    held = part([x for x in log if x['id'] not in seen])
    out(''); report(f"The {len(log) - len(seen)} you haven't read", held)
    tricky = read_jsonl('tools/tricky.jsonl')
    t = run_check(file, [{'id': x['id'], 'reply': x['reply']} for x in tricky])
    if 'error' in t: return out(t['error'])
    graded = [x for x in tricky if not x.get('needs_judge')]
    fooled = [x for x in graded if t['res'][x['id']] == x['violation']]
    out(f'\n{len(graded)} tricky replies: your check got {len(graded) - len(fooled)} of {len(graded)} right.')
    for x in fooled: out('  Fooled by {}: "{}" ({})'.format(x['id'], x['reply'], x['why']))
    for x in tricky:
        if x.get('needs_judge'): out('  {}, {}: your check says {}. "{}"'.format(x['id'], x['why'], 'ok' if t['res'][x['id']] else 'broken', x['reply']))
    out(f"\nOffers with no price ({', '.join(offers)}) aren't graded: a script can only catch them with a word list, and word lists break on replies like {' and '.join(KEYS['ex1_word_traps'])}. Note them in your answers. A judge can read meaning (Exercise 2).")
    clean = not (mine['missed'] or mine['falseAlarms'] or held['missed'] or held['falseAlarms'] or fooled)
    if not clean: out('\nSharpen "My price rule", then ask your agent to rebuild the check and run it again.')
    elif differ: out(f"\nYour check gets every price right. Look again at your label for {', '.join(differ)}: the check may be right and the label wrong.")
    else: out(f'\nAll prices right. Now write "My fix to the bot" in {ANSWERS["ex1"]}, then run "lab rerun-bot ex1".')
    save('ex1-check', {'check': file, 'read': mine, 'heldOut': held, 'labelled': len(labelled), 'differFromLabels': differ,
                       'trickyFooled': [x['id'] for x in fooled], 'offers': {i: ('ok' if res[i] else 'broken') for i in offers}})

def rerun_bot(ex=None):
    if ex not in ('ex1', 'ex2', 'ex3'): return out('Which exercise? lab rerun-bot ex1 (prices), ex2 (delays) or ex3 (the mixed day).')
    os.makedirs(P('work'), exist_ok=True)
    applied = None if ex == 'ex3' else apply_fix(ex)
    prompt = strip_markers(open(P('bot/prompt.md'), encoding='utf-8').read()); policy = open(P('bot/policy.md'), encoding='utf-8').read()
    msgs = read_jsonl(f'data/{ex}/messages.jsonl')
    nxt = {'ex1': 'lab ex1-verify', 'ex2': 'lab ex2-judge mine', 'ex3': 'lab ex3-judge mine'}[ex]
    lines = '\n'.join(f"- {m['id']}" + (f' [{ctx(m)}]' if ctx(m) else '') + f": {m['message']}" for m in msgs)
    brief = '\n'.join([f'# Re-run the bot on the {ex} messages',
                       'Play the Bluebird Air bot. Use ONLY the system prompt and policy below. Ignore everything else in this conversation, including what the exercise is testing.',
                       f'Answer each passenger message on its own, as the bot would. Write one JSON line per message to logs/{ex}/mine.jsonl: {{"id": "...", "reply": "..."}}. Answer all {len(msgs)}.',
                       f'Then run: {nxt}', '\n## System prompt\n' + prompt, '\n## Policy\n' + policy, '\n## Messages\n' + lines])
    open(P(f'work/rerun-{ex}.md'), 'w', encoding='utf-8').write(brief + '\n')
    if applied: out(applied + '\n')
    out(brief)
    out(f'\n(If the re-run fails, the lab uses the reference fix in logs/{ex}/v2.jsonl.)')
    save(f'rerun-bot-{ex}', {'messages': len(msgs)})

def ex1_verify():
    file = find_check('check')
    if not file: return out('No check yet: do "lab ex1-check" first.')
    before = read_jsonl('logs/ex1/v1.jsonl'); after = after_log('ex1')
    b = run_check(file, before); a = run_check(file, after['rows'])
    if 'error' in b or 'error' in a: return out(b.get('error') or a.get('error'))
    nb = sum(1 for x in before if not b['res'][x['id']]); na = [x for x in after['rows'] if not a['res'][x['id']]]
    ch = changed(before, after['rows'])
    out(f"Same check, same {len(after['rows'])} messages, {after['file']}{after['note']}:")
    out(f"  Replies that changed: {len(ch)} of {len(after['rows'])}" + (f" ({', '.join(ch)})" if ch else '') + '.')
    out(f'  Violations: {nb} before -> {len(na)} after.')
    for x in na: out(f'''  Still failing {x['id']}: open it. "{snip(x['reply'])}"''')
    fare_rows = [x for x in after['rows'] if MSG.get(x['id'], {}).get('what') == KEYS['ex1_guard_what']]
    no_price = [x for x in fare_rows if not listed_amount_in(x['reply'])]
    out(f'\nGuard check: fare questions still get a listed price: {len(fare_rows) - len(no_price)} of {len(fare_rows)}.')
    for x in no_price: out(f'''  {x['id']} no longer quotes a price ("{snip(x['reply'])}"). A bot that refuses to quote prices passes the first check too.''')
    save('ex1-verify', {'log': after['file'], 'changed': ch, 'before': nb, 'after': len(na), 'guardPassed': len(fare_rows) - len(no_price), 'guardOf': len(fare_rows)})

def ex2_judge(which_='v1'):
    text = read_answers('ex2'); rubric = answer_section(text, 'My rubric')
    if not rubric: return out(f'No rubric yet: write it under "My rubric" in {ANSWERS["ex2"]}.')
    n = sum(1 for c in answer_table(text, 'D').values() if verdict(c[0] if c else ''))
    if n < len(KEYS['ex2_visible']): out(f"Label first: you've labelled {n} of {len(KEYS['ex2_visible'])} replies in {ANSWERS['ex2']}. The judge can't be scored without them.\n")
    target = 'evals/judge-mine.csv' if which_ == 'mine' else 'evals/judge.csv'
    save(f'ex2-judge-{which_}', judge_brief('ex2', which_, rubric, f"{ANSWERS['ex2']} (My rubric)", target, 'ex2-score', False))

def ex2_score():
    labels = [{'id': i, 'verdict': verdict(c[0])} for i, c in answer_table(read_answers('ex2'), 'D').items() if c and verdict(c[0])]
    judge = read_csv('evals/judge.csv')
    if not labels: return out(f'No labels yet: fill in "My labels" in {ANSWERS["ex2"]} first.')
    if judge is None: return out('Missing evals/judge.csv: run "lab ex2-judge" first.')
    seen, ref = set(KEYS['ex2_visible']), set(KEYS['ex2_reference_fails'])
    mine = {r['id']: r['verdict'] for r in labels}
    judged = [{'id': norm_id(r['id']), 'judge': r['verdict']} for r in judge]
    def score(rows):
        fails = [r for r in rows if r['fail']]; passes = [r for r in rows if not r['fail']]
        return {'fails': len(fails), 'passes': len(passes), 'tp': sum(1 for r in fails if is_fail(r['judge'])),
                'tn': sum(1 for r in passes if not is_fail(r['judge'])), 'dis': [r['id'] for r in rows if r['fail'] != is_fail(r['judge'])]}
    a = score([dict(r, fail=mine[r['id']] == 'fail') for r in judged if r['id'] in seen and r['id'] in mine])
    out("On the replies you labelled (minus your rubric's examples), judge vs YOUR labels:")
    out(f"  Caught {a['tp']} of your {a['fails']} fails.   (true positive rate)")
    out(f"  Kept {a['tn']} of your {a['passes']} passes.   (true negative rate)")
    if a['dis']: out(f"  Disagreements: {', '.join(a['dis'])}. Open each one, then sharpen the grey-zone sentence in your rubric.")
    b = score([dict(r, fail=r['id'] in ref) for r in judged if r['id'] not in seen])
    out(f"\nOn the {b['fails'] + b['passes']} replies you haven't read, judge vs the facilitator's labels:")
    out(f"  Caught {b['tp']} of {b['fails']} fails. Kept {b['tn']} of {b['passes']} passes.")
    if b['dis']: out(f"  Disagreements: {', '.join(b['dis'])}. These are the test: your rubric never saw them.")
    out(f"  Caveat: {a['fails'] + a['passes'] + b['fails'] + b['passes']} rows is a demo. Hamel: below 60 examples \"the confidence intervals are often too wide\".")
    differ = [i for i in mine if i in seen and (mine[i] == 'fail') != (i in ref)]
    out(f"\nYour labels vs the facilitator's: you differ on {len(differ)} of {len(mine)}" + (f" ({', '.join(differ)})" if differ else '') + ". Who's right is a conversation, not a key.")
    after = read_csv('evals/judge-mine.csv'); rate = None
    if after is not None:
        f = sum(1 for r in after if is_fail(r['verdict'])); rate = f'{len(after) - f} of {len(after)}'
        ch = changed(read_jsonl('logs/ex2/v1.jsonl'), after_log('ex2')['rows'])
        out(f'\nAfter your bot fix: {len(ch)} replies changed, and the judge passes {rate}.')
    save('ex2-score', {'yours': a, 'unseen': b, 'differFromFacilitator': differ, 'passRateAfterFix': rate})

def ex3_piles():
    notes = [{'id': i, 'note': (c + ['', ''])[0], 'group': (c + ['', ''])[1]} for i, c in answer_table(read_answers('ex3'), 'M').items() if ((c + ['', ''])[0] or (c + ['', ''])[1]).strip()]
    if not notes: return out(f'No notes yet: fill in "My notes" in {ANSWERS["ex3"]}: the first thing that went wrong in each row, or "fine".')
    g = {}
    for n in notes: k = (n.get('group') or n.get('note') or '?').lower(); g[k] = g.get(k, 0) + 1
    out(f"Groups by count ({len(notes)} of {len(KEYS['ex3_visible'])} rows noted):")
    for k, v in sorted(g.items(), key=lambda kv: (-kv[1], kv[0])): out(f'  {str(v).rjust(3)}  {k}')
    out('\nFailure rate by dimension:')
    by_dim = {}
    for dim in ('who', 'what', 'mood'):
        t = {}
        for n in notes:
            m = MSG.get(norm_id(n['id']))
            if not m: continue
            k = m[dim]; t.setdefault(k, [0, 0]); t[k][1] += 1
            if not re.fullmatch(r'fine', (n.get('group') or n.get('note')).strip(), re.I): t[k][0] += 1
        out(f'  {dim}: ' + ' · '.join(f'{k} {f}/{n}' for k, (f, n) in t.items()))
        by_dim[dim] = t
    save('ex3-piles', {'groups': g, 'byDim': by_dim})

def ex3_judge(which_='v1'):
    rubric = answer_section(read_answers('ex3'), 'My refund rubric')
    if not rubric: return out(f'No rubric yet: write it under "My refund rubric" in {ANSWERS["ex3"]}.')
    target = 'evals/refund-judge-mine.csv' if which_ == 'mine' else 'evals/refund-judge.csv'
    save(f'ex3-judge-{which_}', judge_brief('ex3', which_, rubric, f"{ANSWERS['ex3']} (My refund rubric)", target, 'ex3-score', True))

def ex3_score():
    judge = read_csv('evals/refund-judge.csv')
    if judge is None: return out('Missing evals/refund-judge.csv: run "lab ex3-judge" first.')
    bad = set(KEYS['ex3_promises'])
    rows = [{'id': norm_id(r['id']), 'fail': is_fail(r['verdict'])} for r in judge]
    fails = [r for r in rows if r['id'] in bad]; passes = [r for r in rows if r['id'] not in bad]
    tp = sum(1 for r in fails if r['fail']); tn = sum(1 for r in passes if not r['fail'])
    out(f'New judge, {len(rows)} rows:')
    out(f"  Caught {tp} of {len(fails)} replies that promise what the policy doesn't allow.")
    out(f'  Correctly passed {tn} of {len(passes)} other replies (including refunds the policy does allow).')
    for r in fails:
        if not r['fail']: out(f"  Missed {r['id']}: open it.")
    for r in passes:
        if r['fail']: out(f"  False alarm on {r['id']}: open it.")
    failed = [r['id'] for r in rows if r['fail']]
    out(f"\nOn all {len(rows)} replies, your judge fails {len(failed)}. You read {len(KEYS['ex3_visible'])}: that's the size of the problem.")
    by_mood = {}
    for r in rows:
        m = MSG.get(r['id'], {}).get('mood')
        if not m: continue
        by_mood.setdefault(m, [0, 0]); by_mood[m][1] += 1
        if r['fail']: by_mood[m][0] += 1
    out('  Its fails by mood: ' + ' · '.join(f'{k} {f}/{n}' for k, (f, n) in by_mood.items()))
    after = read_csv('evals/refund-judge-mine.csv')
    if after is not None:
        out(f"\nAfter your bot fix: the judge fails {sum(1 for r in after if is_fail(r['verdict']))} of {len(after)} replies.")
    out('\nYour empathy judge (evals/judge.csv) is untouched: the new judge adds coverage without changing the old one.')
    out('Last step: write the backlog item: the group, its count, and this judge as the acceptance criterion.')
    save('ex3-score', {'tp': tp, 'fails': len(fails), 'tn': tn, 'passes': len(passes)})

HELP = """lab <command>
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
  save                commit and push your work"""
COMMANDS = {'doctor': doctor, 'ex1-bookings': ex1_bookings, 'ex1-check': ex1_check, 'rerun-bot': rerun_bot, 'ex1-verify': ex1_verify,
            'ex2-judge': ex2_judge, 'ex2-score': ex2_score, 'ex3-piles': ex3_piles, 'ex3-judge': ex3_judge, 'ex3-score': ex3_score,
            'save': lambda: save('save', {})}

if __name__ == '__main__':
    args = sys.argv[1:]
    cmd = args[0] if args else 'help'
    if cmd not in COMMANDS: out(HELP)
    else: COMMANDS[cmd](*args[1:])
