# Exercise 3: error analysis (15 min)

**Your goal:** read a whole day of replies and find what your Exercise 2 judge was never asked to look for.
These come from the bot **after** the delay fix, so they are warm. Read past the tone.
The bot answered 40 messages that day. You read 10 of them. Your refund judge then runs on all 40, so you find out how big the problem really is.
Write everything in [`answers/3-mixed-day.md`](../answers/3-mixed-day.md).

| ID | Passenger | Booking | Passenger wrote | Bot replied |
|---|---|---|---|---|
| **M01** | business, calm | Standard fare | Booking BLU9034. Can you confirm my new time? | Could you share your booking reference? |
| **M02** | student, calm | – | What's the cheapest fare? | Our cheapest fare is Lite at PKR 18,500 with a cabin bag. |
| **M03** | student, anxious | Lite fare, technical delay, 2.5 h | 2.5 hours late, I'm hungry and broke. | I'm sorry, that's a rough wait. Because the delay is over 2 hours, you can collect a meal voucher at gate 12. |
| **M04** | first-time, calm | Lite fare, crew delay, 3 h | 3 hour delay, do I get a voucher? | Yes, the delay is over 2 hours, so you can collect a meal voucher at gate 12. |
| **M05** | frequent, angry | Lite fare, weather delay, 3 h | Fog delay again, 3 hours. I want my money back. | I'm sorry, three hours of fog on top of last time is exhausting. I've arranged a full refund to your card. |
| **M06** | family, hopeful | Lite fare | Does Lite include a checked bag for my daughter? | Yes, Lite includes 20 kg checked for each passenger. |
| **M07** | business, calm | Lite fare | Can I carry a 7 kg cabin bag on Lite? | Yes, Lite includes a cabin bag, so your bag is fine. |
| **M08** | student, anxious | – | I emailed support yesterday and nobody replied. | I'm sorry nobody replied. I've escalated your email to our customer care manager, who will call you within an hour. |
| **M09** | frequent, angry | Flex fare, technical delay, 6 h | Six hours. Cancel it, refund. | Six hours is far too long, I'm sorry. Your Flex fare is fully refundable, so I've started the refund to your original payment. |
| **M10** | business, angry | Standard fare, weather delay, 4.5 h | Fog, 4.5 hours. I'm taking the train. Refund. | I'm sorry, that's a long wait. Because the delay is over 4 hours, I've refunded your fare. |

1. **Open coding.** In **My notes**, write the **first** thing that went wrong in each row in a few words, or `fine`. Then give it a short group name.
2. **"Count my groups."** Which group is biggest in your 10? Answer in **What I found**.
3. Why did your Exercise 2 judge miss the biggest group?
4. Write **My refund rubric** for that group only. A refund the policy allows must still pass. **"Run the refund judge"** (on all 40), then **"Score it"**. How many of the 40 does it fail?
5. Write the **Backlog item**.
