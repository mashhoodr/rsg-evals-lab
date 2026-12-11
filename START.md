# RSG evals lab

You're the product owner of the **Bluebird Air** support bot (`bot/prompt.md`, following `bot/policy.md`).
Your job: find what's wrong with its replies, build evals that catch it, fix the bot, and prove the fix worked.
You won't write code. You tell your agent what you want, and it runs `./lab` commands that give you feedback on the spot.
Everyone in the room sees exactly the same replies.

First: ask your agent **"run lab doctor"**.

| Exercise | Read | Write your answers in | Time |
|---|---|---|---|
| 1. Rules a script can check | [exercises/1-prices.md](exercises/1-prices.md): 12 bookings, 10 price replies | [answers/1-prices.md](answers/1-prices.md) | 15 min |
| 2. A rubric and an AI judge | [exercises/2-delays.md](exercises/2-delays.md): 10 delay replies | [answers/2-delays.md](answers/2-delays.md) | 20 min |
| 3. Error analysis | [exercises/3-mixed-day.md](exercises/3-mixed-day.md): 10 replies from one busy day | [answers/3-mixed-day.md](answers/3-mixed-day.md) | 15 min |

Each exercise page has the replies to read and the questions. Keep its answers file open beside it.
Your answers are pushed to your fork every time a `lab` command runs.
