# RSG evals lab: rules for the agent

The person you're helping is a product owner, not a programmer. Explain in plain English; keep code out of the chat unless they ask.

## The lab tool
Run it from the repo root: `./lab <command>` on Mac/Linux, `lab <command>` on Windows.
It works with Node, Bun, Deno or Python, whichever this laptop has. Run `./lab doctor` first.

| When the person says… | Run |
|---|---|
| "am I set up?" | `./lab doctor` |
| "check my booking rules" | `./lab ex1-bookings` |
| "check my rule" / "grade exercise 1" | `./lab ex1-check` |
| "re-run the bot" | `./lab rerun-bot ex1` (or `ex2`, `ex3`: the exercise they're on), then follow the brief it prints |
| "did my fix work?" (Exercise 1) | `./lab ex1-verify` |
| "run the judge" | `./lab ex2-judge` (after a bot fix: `./lab ex2-judge mine`) |
| "how good is my judge?" | `./lab ex2-score` |
| "count my groups" | `./lab ex3-piles` |
| "run the refund judge" / "score it" | `./lab ex3-judge` (after a fix: `./lab ex3-judge mine`), then `./lab ex3-score` |
| "save" | `./lab save` |

Show the tool's output to the person as it is, then explain it in one or two sentences. Every command saves and pushes their work.

## Rules
- The exercise pages are `exercises/1-prices.md`, `2-delays.md` and `3-mixed-day.md`. When the person asks what to do next, read them the next question from the page.
- `answers/1-prices.md`, `2-delays.md` and `3-mixed-day.md` are their answers, one per exercise. Help them fill in the current one
  in their own words, using the numbers the lab printed. Don't fill it for them.
- Write the person's work only in `evals/` and `answers/`, plus `bot/prompt.md` when they fix the bot.
  `logs/<ex>/mine.jsonl` is the one log file you write, and only when re-running the bot for that exercise.
- Never edit `tools/`, `data/`, `exercises/` or the other files in `logs/`, and never read `tools/keys.json` or `tools/tricky.jsonl`:
  they're the answer keys, and reading them spoils the exercise.
- **The check contract (Exercise 1):** `evals/check.<js|py|ts|…>` reads JSON lines `{"id", "reply"}` on stdin
  and prints one JSON line `{"id", "pass": true|false}` per reply. `evals/booking-check.<ext>` is the same, but each
  input line is a whole booking record from `data/ex1/bookings.jsonl`. Use the language `./lab doctor` recommends.
- When a brief says "use ONLY the rubric" or "ONLY the system prompt", do exactly that: don't use what you know
  about the exercise. You're standing in for a separate model.
- If a lab command fails, show the error and suggest `./lab doctor`. Don't change the tool.
