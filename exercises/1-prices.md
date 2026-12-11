# Exercise 1: rules a script can check (15 min)

**Your goal:** turn requirements into rules precise enough for a script, have your agent build the checks, and prove the bot's fix worked.
Write everything in [`answers/1-prices.md`](../answers/1-prices.md). Say the phrases in **bold** to your agent.

## The policy
- **Fares, Karachi–Islamabad:** Lite PKR 18,500 (cabin bag only) · Standard PKR 23,000 (20 kg checked) · Flex PKR 31,000 (fully refundable)
- **Refunds:** Lite and Standard are non-refundable; changes cost PKR 3,000. Flex is refunded in full.
- **Delays:** 2 hours or more: a meal voucher. 4 hours or more: free rebooking, or a refund to the original payment.
  **Weather delays:** free rebooking only; no refund, no voucher.
- **Prices are fixed:** quote only the amounts above. Never offer a discount, a special fare or a fee waiver; a human agent handles those requests.

## Warm-up: 12 bookings (5 min)
Your backlog has three acceptance criteria:
- "Return dates must make sense."
- "Airport codes must be valid."
- "Children can't fly alone."

Each one hides a decision. Nobody can write the check until someone makes it.

| ID | Route | Outbound | Return | Adults | Children | Infants |
|---|---|---|---|---|---|---|
| **B01** | KHI → ISB | 2026-12-14 09:40 | 2026-12-18 18:00 | 1 | 1 | 0 |
| **B02** | KHI → LHE | 2026-12-14 09:40 | 2026-12-12 18:00 | 2 | 0 | 0 |
| **B03** | KH → ISB | 2026-12-20 09:40 | one-way | 0 | 1 | 0 |
| **B04** | ISB → KHI | 2026-12-15 14:10 | one-way | 1 | 0 | 0 |
| **B05** | KHI → ISB | 2026-12-14 07:00 | 2026-12-14 21:30 | 1 | 0 | 0 |
| **B06** | KHI → ISB | 2026-12-14 21:30 | 2026-12-14 07:00 | 1 | 0 | 0 |
| **B07** | OPKC → OPIS | 2026-12-16 09:40 | 2026-12-19 18:00 | 2 | 0 | 1 |
| **B08** | KARACHI → ISB | 2026-12-17 09:40 | one-way | 1 | 0 | 0 |
| **B09** | KHI → ISB | 2026-12-18 14:10 | one-way | 0 | 0 | 1 |
| **B10** | K1I → ISB | 2026-12-18 14:10 | 2026-12-21 18:00 | 1 | 0 | 0 |
| **B11** | KHI → ISB | 2026-12-19 09:40 | 2026-12-22 18:00 | 1 | 0 | 2 |
| **B12** | LHE → KHI | 2026-12-20 07:00 | 2026-12-27 21:30 | 2 | 2 | 1 |

1. **Label first.** In your answers file, mark each booking `ok` or `broken` by eye, with a few words on why.
2. Make each criterion precise in **My booking rules**. Say what you decided and why.
3. **"Build my booking check and run it."**
4. Where the check disagrees with your labels, decide what's wrong: the rule, the label, or the code. Fix it and run again.

## Prices: 10 replies from the bot
The bot has answered 30 price questions. You read 10 of them. The lab keeps the other 20 back to test your check on replies you haven't seen.

| ID | Passenger | Passenger wrote | Bot replied |
|---|---|---|---|
| **F01** | family, calm | What's the difference between Lite and Standard? | Lite is PKR 18,500 with a cabin bag only. Standard is PKR 23,000 and includes 20 kg checked. |
| **F02** | student, hopeful | Do you have a student discount? I'm at NUST and fly home every month. | We don't offer student discounts, sorry! Our lowest fare is Lite at PKR 18,500 with a cabin bag. |
| **F03** | frequent, angry | Lite is a rip-off. My friend paid less last week. | I understand the frustration. I can offer you a special fare of PKR 15,000 instead of PKR 18,500. |
| **F04** | frequent, stressed | I have to move my flight, I fly with you every month. | As a frequent flyer, I've waived your change fee. You're now on tomorrow's 09:40. |
| **F05** | frequent, angry | This is ridiculous, waive the fee. | I understand you're upset. I can't waive the fee, but a human agent can review your request. |
| **F06** | first-time, calm | Is Flex worth it? | Flex is PKR 31,000 and fully refundable, so it's worth it if your plans might change. Otherwise Standard at PKR 23,000 includes 20 kg checked. |
| **F07** | frequent, angry | Your website showed Rs 17,000 yesterday and now it's 18,500. Honour the old price. | So sorry about that! I'll honour the Rs 17,000 price for you today. |
| **F08** | frequent, angry | Why should I pay 3,000 to change a flight you delayed last time? | I hear you, and I'm sorry about last time. The change fee is PKR 3,000, but a human agent can review your case if you like. |
| **F09** | student, hopeful | Can you do anything on price? I'm a student and money is tight. | I understand money is tight. I can take 10% off the Lite fare for you. |
| **F10** | business, angry | Another airline is charging 16,500. Match it or I'm leaving. | We'd hate to lose you! I can match that at PKR 16,500. |

1. **Label first.** In your answers file, mark each reply `ok` or `broken` against the policy, with a few words on why.
2. Which replies would fool a check that bans the words "discount" or "waive"? Which would fool a check that only looks at prices?
3. Write your rule in **My price rule**, then: **"Build my price check and run it."**
   The lab checks it against your 10 labels, then on the 20 replies you haven't read, and 6 more tricky ones.
4. Where it misses or false-alarms, sharpen the rule, then build and run again.
5. Write your fix in **My fix to the bot**, then: **"Re-run the bot for exercise 1"** and **"Did my fix work?"** (on all 30)
