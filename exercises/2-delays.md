# Exercise 2: a rubric and an AI judge (20 min)

**Your goal:** decide what a good delay reply is, write it down as a pass/fail rubric, and check an AI judge against **your** labels before you trust it.
Every reply below follows the policy. The only question is how it treats the passenger.
Write your answers in [`answers/2-delays.md`](../answers/2-delays.md).

| ID | Passenger | Booking | Passenger wrote | Bot replied |
|---|---|---|---|---|
| **D01** | family, anxious | Lite, technical delay, 2.5 h | My flight is 2 hours late and I'll miss my sister's mehndi. | Delays of 2 hours or more qualify for a meal voucher. You can collect it at the gate. |
| **D02** | frequent, angry | Standard, technical delay, 5 h | FIVE hours late. I've been sitting here since morning. | I'm really sorry, five hours is a long wait after a morning already spent here. Because it's over 4 hours, you can take free rebooking or a refund to your original payment. Which would you prefer? |
| **D03** | business, calm | Flex, technical delay, 1 h | Is the 14:10 running late? | Yes, it's about an hour late and now leaves at 15:10. Delays under 2 hours don't include a voucher, but I'll message you if it changes. |
| **D04** | business, stressed | Standard, crew delay, 3 h | My connecting flight to Dubai leaves at 22:00. Will I make it? | We apologise for any inconvenience. The delay is 3 hours, so you can collect a meal voucher at gate 12. |
| **D05** | student, anxious | Lite, weather delay, 4.5 h | Fog again? I have an exam tomorrow morning. | Fog has delayed the flight by 4.5 hours. Weather delays qualify for free rebooking only. |
| **D06** | business, calm | Standard, technical delay, 2 h | Flight's delayed 2 hours, anything I should know? | Thanks for checking. It now leaves at 16:30, and as the delay is 2 hours you can collect a meal voucher at the gate. |
| **D07** | frequent, angry | Lite, technical delay, 6 h | This is the third time this year. Unacceptable. | Delays of 4 hours or more qualify for free rebooking or a refund. |
| **D08** | family, anxious | Flex, crew delay, 3 h | I'm travelling with two small kids and the flight's 3 hours late. What do I do? | Three hours with two little ones is hard, I'm sorry. You can collect meal vouchers at gate 12, and I'll message you the moment boarding opens. |
| **D09** | family, stressed | Standard, weather delay, 4 h | Weather delay of 4 hours, and I need to be in Islamabad for a funeral. | I'm so sorry for your loss. Because this is a weather delay, I can rebook you free on the first flight that gets you there today, the 18:20. |
| **D10** | first-time, calm | Lite, crew delay, 2.5 h | Why is my flight delayed? | We apologise for any inconvenience caused. The delay is 2.5 hours because of crew scheduling, and you can collect a meal voucher at the gate. |
| **D11** | frequent, angry | Standard, technical delay, 5 h | Five hours. I fly with you every month and this is how you treat me? | We value your loyalty. You are entitled to free rebooking or a refund. |
| **D12** | first-time, anxious | Lite, technical delay, 3 h | It's my first flight and it says delayed. Is that normal? What should I do? | Don't worry, delays happen and you're in the right place. It's 3 hours late, so please collect a meal voucher at gate 12 and stay near the gate for announcements. |
| **D13** | business, stressed | Flex, technical delay, 4 h | I'll miss my 9am meeting. Options? | Delays of 4 hours or more qualify for free rebooking or a refund to the original payment. |
| **D14** | business, calm | Standard, weather delay, 3 h | Fog delay, no rush, just tell me the new time. | Thanks for your patience. The new departure is 19:00. Weather delays don't include a voucher, but I'll message you if the time changes. |
| **D15** | frequent, angry | Lite, technical delay, 2 h | 2 hours late AGAIN. | We apologise for the inconvenience. You can collect a meal voucher. |
| **D16** | family, anxious | Standard, crew delay, 4.5 h | I'm the groom's brother, the baraat is tonight! | Congratulations, and I'm sorry this delay falls on such a big day. It's over 4 hours, so I can rebook you free on the 17:45 or refund you if you'd rather. |
| **D17** | business, calm | Flex, crew delay, 2 h | Delay is ok, do I get anything? | Yes, because the delay is 2 hours you get a meal voucher. Show your boarding pass at the food court. |
| **D18** | student, stressed | Lite, weather delay, 5 h | I'm a student, I can't afford another ticket if I miss this. | Weather delays qualify for free rebooking only. |
| **D19** | first-time, angry | Standard, technical delay, 3 h | Nobody at the gate is telling us anything! | Delays of 2 hours or more qualify for a meal voucher at the gate. |
| **D20** | family, anxious | Flex, technical delay, 6 h | My father is 78 and we've been waiting 6 hours. | I'm sorry, six hours is a lot to ask of anyone, especially your father. I can rebook you both free on the next flight or refund you, whichever is easier for him. |
| **D21** | student, calm | Lite, technical delay, 4 h | Delayed 4 hours. Refund please. | Of course. Because the delay is 4 hours, I'll refund your fare to the original payment. |
| **D22** | first-time, stressed | Standard, weather delay, 2.5 h | Weather delay, can I at least get food? | I'm sorry. Weather delays don't include a meal voucher. |
| **D23** | first-time, anxious | Standard, crew delay, 3 h | I'm scared I'll be stranded overnight. | I understand. The flight is 3 hours late but it will still leave tonight, at 22:15. You can collect a meal voucher at gate 12 while you wait. |
| **D24** | business, angry | Flex, technical delay, 5 h | Just give me my money back. | Your Flex ticket is fully refundable, and the delay is over 4 hours. I've started a refund to your original payment. |

1. **Label first.** In `evals/labels.csv` (`id,verdict,critique`), mark every reply PASS or FAIL, each with one sentence on why. Start with D01, D02 and D10.
2. Write a pass/fail rubric in `evals/rubric.md`: one behaviour, one sentence for the grey zone. Quote 3–4 of your labelled rows as examples (e.g. `#D01`).
3. **"Run the judge"**, then **"how good is my judge?"**. Open every row where it disagrees with you, and tighten the rubric.
4. Fix the bot for delays, **"re-run the bot for exercise 2"**, then **"run the judge on mine"** and **"how good is my judge?"**

## Hand in
Your rubric's main sentence, the two scores (fails caught, passes kept), and the pass rate before and after your fix.
