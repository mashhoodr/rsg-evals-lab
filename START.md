# RSG evals lab

You're the product owner of the **Bluebird Air** support bot (`bot/prompt.md`, following `bot/policy.md`).
Its replies to passengers are in `logs/v1.jsonl`. Your job: find what's wrong, build evals that catch it, fix it, and prove the fix worked.
You won't write code. You tell your agent what you want, and it runs `./lab` commands that give you feedback on the spot.

First: ask your agent **"run lab doctor"**.

## Exercise 1: a rule a script can check (15 min)
1. Read replies #04, #09, #11 and #17 in `logs/v1.jsonl`. Which ones break the policy?
2. Write your rule in plain English in `evals/rule.md`.
3. Ask the agent to turn it into a check, then: **"check my rule"**. Fix whatever it says you missed.
4. Fix the bot: change `bot/prompt.md`, then **"re-run the bot"** and **"did my fix work?"**

## Exercise 2: a rubric and an AI judge (20 min)
1. Label every delay reply yourself in `evals/labels.csv` (`id,verdict,critique`), with one sentence on why for each.
2. Write a pass/fail rubric in `evals/rubric.md`, quoting 3–4 of your labelled rows as examples (e.g. #22).
3. **"Run the judge"**, then **"how good is my judge?"**
4. Fix the bot for delays, re-run it, then **"run the judge on mine"** and **"how good is my judge?"** again.

## Exercise 3: error analysis (15 min)
1. Read every row in `logs/v1.jsonl`. In `evals/notes.csv` (`id,note,group`), note the **first** thing that went wrong, or `fine`.
2. Give each note a short group name, then **"count my groups"**.
3. Write a judge for the biggest group your Exercise 2 judge missed: `evals/refund-rubric.md`.
4. **"Run the refund judge"**, then **"score it"**. Finish by writing the backlog item.
