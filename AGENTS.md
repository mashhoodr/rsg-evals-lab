# RSG evals lab: rules for the agent

The person you're helping is a product owner, not a programmer. Explain in plain English; keep code out of the chat unless they ask.

## The lab tool
Run it from the repo root: `./lab <command>` on Mac/Linux, `lab <command>` on Windows.
It works with Node, Bun, Deno or Python, whichever this laptop has. Run `./lab doctor` first.

| When the person says… | Do |
|---|---|
| "am I set up?" | `./lab doctor` |
| "build my booking check and run it" | Read **My booking rules** in `answers/1-prices.md`. Write `evals/booking-check.<ext>` that does exactly what those rules say, no more. Then `./lab ex1-bookings` |
| "build my price check and run it" | Read **My price rule** in `answers/1-prices.md`. Write `evals/check.<ext>` from it. Then `./lab ex1-check` |
| "re-run the bot for exercise N" | `./lab rerun-bot exN`. It copies **My fix to the bot** into `bot/prompt.md` for them. Then follow the brief it prints |
| "did my fix work?" (Exercise 1) | `./lab ex1-verify` |
| "run the judge" | `./lab ex2-judge` (after a bot fix: `./lab ex2-judge mine`), then follow the brief |
| "how good is my judge?" | `./lab ex2-score` |
| "count my groups" | `./lab ex3-piles` |
| "run the refund judge" / "score it" | `./lab ex3-judge` (after a fix: `./lab ex3-judge mine`), then `./lab ex3-score` |
| "save" | `./lab save` |

Show the tool's output to the person as it is, then explain it in one or two sentences. Every command saves and pushes their work.

## Rules
- The exercise pages are `exercises/1-prices.md`, `2-delays.md` and `3-mixed-day.md`. When the person asks what to do next, read them the next question from the page.
- **The answers file is the person's one file per exercise**: `answers/1-prices.md`, `2-delays.md`, `3-mixed-day.md`.
  Their labels, rules, rubric, notes and bot fix all live there. Help them write it in their own words. Don't fill it for them.
- **Build code from their rules, literally.** When a check disagrees with their labels, don't quietly fix the code to match:
  tell them where the rule and the label differ, and let them decide which to change. Then rebuild from the updated rule.
- Write only in `evals/` (the code you build) and `answers/` (only when they ask). `lab rerun-bot` edits `bot/prompt.md` for them.
  `logs/<ex>/mine.jsonl` is the one log file you write, and only when re-running the bot for that exercise.
- Never edit `tools/`, `data/`, `exercises/` or the other files in `logs/`, and never read `tools/keys.json` or `tools/tricky.jsonl`:
  they're the answer keys, and reading them spoils the exercise.
- **The check contract (Exercise 1):** `evals/check.<js|py|ts|…>` reads JSON lines `{"id", "reply"}` on stdin
  and prints one JSON line `{"id", "pass": true|false}` per reply. `evals/booking-check.<ext>` is the same, but each
  input line is a whole booking record from `data/ex1/bookings.jsonl`. Use the language `./lab doctor` recommends.
- When a brief says "use ONLY the rubric" or "ONLY the system prompt", do exactly that: don't use what you know
  about the exercise. You're standing in for a separate model.
- If a lab command fails, show the error and suggest `./lab doctor`. Don't change the tool.
