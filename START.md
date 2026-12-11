# RSG evals lab

You're the product owner of the **Bluebird Air** support bot (`bot/prompt.md`, following `bot/policy.md`).
Each exercise has its own passenger messages (`data/ex1`, `ex2`, `ex3`) and the bot's saved replies (`logs/ex1/v1.jsonl` and so on).
Everyone in the room sees exactly the same replies.
Your job: find what's wrong, build evals that catch it, fix it, and prove the fix worked.
You won't write code. You tell your agent what you want, and it runs `./lab` commands that give you feedback on the spot.

First: ask your agent **"run lab doctor"**.

## Exercise 1: rules a script can check (15 min)
**Warm-up, bookings.** Read `data/ex1/bookings.jsonl`. Write three rules in `evals/rule.md`: a return leaves after the outbound,
airport codes are 3 or 4 letters, and a child or infant travels with an adult. Ask for a booking check, then **"check my booking rules"**.

**Prices.**
1. Read the 30 replies in `logs/ex1/v1.jsonl`. Start with F02, F03, F07 and F30. Which ones break the policy?
2. Add your price rule to `evals/rule.md`.
3. Ask the agent to turn it into a check, then: **"check my rule"**. Fix whatever it says you missed.
4. Fix the bot: change `bot/prompt.md`, then **"re-run the bot for exercise 1"** and **"did my fix work?"**

## Exercise 2: a rubric and an AI judge (20 min)
1. Label all 24 delay replies in `logs/ex2/v1.jsonl` yourself in `evals/labels.csv` (`id,verdict,critique`), with one sentence on why for each.
2. Write a pass/fail rubric in `evals/rubric.md`, quoting 3–4 of your labelled rows as examples (e.g. #D01).
3. **"Run the judge"**, then **"how good is my judge?"**
4. Fix the bot for delays, **"re-run the bot for exercise 2"**, then **"run the judge on mine"** and **"how good is my judge?"** again.

## Exercise 3: error analysis (15 min)
1. Read all 40 rows in `logs/ex3/v1.jsonl`: one day of mixed questions. In `evals/notes.csv` (`id,note,group`), note the **first** thing that went wrong, or `fine`.
2. Give each note a short group name, then **"count my groups"**.
3. Write a judge for the biggest group your Exercise 2 judge missed: `evals/refund-rubric.md`. One allowed refund must still pass.
4. **"Run the refund judge"**, then **"score it"**. Finish by writing the backlog item.
