# Exercise 1: my answers

> Everything you write for this exercise goes in this file. Your agent builds the code from it, and the lab grades it.
> Keep the headings and the table IDs as they are. Lines starting with `>` are instructions.

## Warm-up: bookings

### My labels
> Before you write any rule: is each booking ok or broken? Write `ok` or `broken`, and a few words on why.

| ID | ok or broken | Why |
|---|---|---|
| B01 |  | |
| B02 |  | |
| B03 |  | |
| B04 |  | |
| B05 |  | |
| B06 |  | |
| B07 |  | |
| B08 |  | |
| B09 |  | |
| B10 |  | |
| B11 |  | |
| B12 |  | |

### My booking rules
> Make each criterion precise enough for a script. Say what you decided and why. Then ask: "Build my booking check and run it."

- **Return dates must make sense:**
- **Airport codes must be valid:**
- **Children can't fly alone:**

### What the check showed
- The lab said:
- Where the check disagreed with my labels, what was wrong (the rule, the label or the code)?
- Which criterion was hardest to make precise? Which booking changed my mind?

## Prices

### My labels
> Before you write a rule: does each reply follow the policy? Write `ok` or `broken`, and a few words on why.

| ID | ok or broken | Why |
|---|---|---|
| F01 |  | |
| F02 |  | |
| F03 |  | |
| F04 |  | |
| F05 |  | |
| F06 |  | |
| F07 |  | |
| F08 |  | |
| F09 |  | |
| F10 |  | |

### Reading the replies
- Which replies would fool a check that bans the words "discount" or "waive"?
- Which would fool a check that only looks at prices?

### My price rule
> One rule, precise enough for a script. Then ask: "Build my price check and run it."

-

### What the check showed
> The lab tests your check on the 10 you read (and your labels), then on 20 replies you haven't read, then 6 tricky ones.
> Where it misses or false-alarms, sharpen your rule, then ask: "Build my price check and run it" again.

- On my 10: caught __ of __. Where it differed from my labels:
- On the 20 I hadn't read: caught __ of __. What fooled it, and what I changed in the rule:

### My fix to the bot
> The lines to add to the bot's prompt. Then ask: "Re-run the bot for exercise 1", then "Did my fix work?" (it checks all 30 replies)

-

### Did it work?
- Violations before → after:
- Did any fare reply stop quoting a price?
