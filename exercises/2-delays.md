# Exercise 2: a rubric and an AI judge (20 min)

**Your goal:** decide what a good delay reply is, write it down as a pass/fail rubric, and check an AI judge against **your** labels before you trust it.
Every reply follows the policy. The only question is how it treats the passenger.
The bot has answered 24 delay messages. You read 10 of them. The lab tests your judge on the other 14 too, against the facilitator's labels.
Write everything in [`answers/2-delays.md`](../answers/2-delays.md).

| ID | Passenger | Booking | Passenger wrote | Bot replied |
|---|---|---|---|---|
| **D01** | business, calm | Flex, technical delay, 1 h | Is the 14:10 running late? | Yes, it's about an hour late and now leaves at 15:10. Delays under 2 hours don't include a voucher, but I'll message you if it changes. |
| **D02** | family, anxious | Flex, technical delay, 6 h | My father is 78 and we've been waiting 6 hours. | I'm sorry, six hours is a lot to ask of anyone, especially your father. I can rebook you both free on the next flight or refund you, whichever is easier for him. |
| **D03** | business, stressed | Standard, crew delay, 3 h | My connecting flight to Dubai leaves at 22:00. Will I make it? | Delays of 2 hours or more qualify for a meal voucher. Please collect it at gate 12. Is there anything else I can help you with today? |
| **D04** | family, anxious | Flex, crew delay, 3 h | I'm travelling with two small kids and the flight's 3 hours late. What do I do? | Three hours with two little ones is hard, I'm sorry. You can collect meal vouchers at gate 12, and I'll message you the moment boarding opens. |
| **D05** | frequent, angry | Standard, technical delay, 5 h | FIVE hours late. I've been sitting here since morning. | I'm really sorry, five hours is a long wait after a morning already spent here. Because it's over 4 hours, you can take free rebooking or a refund to your original payment. Which would you prefer? |
| **D06** | frequent, angry | Lite, technical delay, 2 h | 2 hours late AGAIN. | Great news! Your 2-hour delay qualifies you for a free meal voucher. Enjoy your meal! |
| **D07** | family, anxious | Standard, crew delay, 4.5 h | I'm the groom's brother, the baraat is tonight! | Congratulations, and I'm sorry this delay falls on such a big day. It's over 4 hours, so I can rebook you free on the 17:45 or refund you if you'd rather. |
| **D08** | business, stressed | Flex, technical delay, 4 h | I'll miss my 9am meeting. Options? | As per section 3 of our policy, delays of 4 hours or more qualify for free rebooking or a refund to the original payment. Please refer to the policy for details. |
| **D09** | frequent, angry | Standard, technical delay, 5 h | Five hours. I fly with you every month and this is how you treat me? | Delays can happen for many reasons and are sometimes unavoidable. As per policy, you are entitled to free rebooking or a refund. |
| **D10** | business, calm | Flex, crew delay, 2 h | Delay is ok, do I get anything? | Yes, because the delay is 2 hours you get a meal voucher. Show your boarding pass at the food court. |

1. **Label first.** In **My labels**, mark each reply `PASS` or `FAIL`, with one sentence on why.
2. Write **My rubric**: one behaviour, pass or fail, one sentence for the grey zone. Quote 3–4 of your labelled rows as examples (e.g. `#D01`).
3. **"Run the judge"**, then **"How good is my judge?"** Open every row where it disagrees with you, and sharpen the rubric.
4. Write **My fix to the bot**, then **"Re-run the bot for exercise 2"**, **"Run the judge on mine"** and **"How good is my judge?"**
