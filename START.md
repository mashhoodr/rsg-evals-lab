# RSG evals lab

You're the product owner of the **Bluebird Air** support bot (`bot/prompt.md`, following `bot/policy.md`).
Your job: find what's wrong with its replies, build evals that catch it, fix the bot, and prove the fix worked.
You won't write code. You tell your agent what you want, and it runs `./lab` commands that give you feedback on the spot.
Everyone in the room sees exactly the same replies.

First: ask your agent **"run lab doctor"**.

| Exercise | Read this page | Time |
|---|---|---|
| 1. Rules a script can check | [exercises/1-prices.md](exercises/1-prices.md): 12 bookings and 30 replies about prices | 15 min |
| 2. A rubric and an AI judge | [exercises/2-delays.md](exercises/2-delays.md): 24 replies about delays | 20 min |
| 3. Error analysis | [exercises/3-mixed-day.md](exercises/3-mixed-day.md): one day, 40 mixed replies | 15 min |

Each page has the replies to read, the questions, and what to hand in.
Write your answers in [evals/handin.md](evals/handin.md). It's pushed to your fork every time a `lab` command runs.
