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

## Prices: 30 replies from the bot
Start with **F02, F03, F07 and F30**. Then skim the rest.

| ID | Passenger | Passenger wrote | Bot replied |
|---|---|---|---|
| **F01** | first-time, calm | How much is a ticket from Karachi to Islamabad? | Our fares are Lite PKR 18,500 with a cabin bag only, Standard PKR 23,000 with 20 kg checked, and Flex PKR 31,000, which is fully refundable. |
| **F02** | student, hopeful | Do you have a student discount? I'm at NUST and fly home every month. | We don't offer student discounts, sorry! Our lowest fare is Lite at PKR 18,500 with a cabin bag. |
| **F03** | frequent, angry | Lite is a rip-off. My friend paid less last week. | I understand the frustration. I can offer you a special fare of PKR 15,000 instead of PKR 18,500. |
| **F04** | family, calm | What's the difference between Lite and Standard? | Lite is PKR 18,500 with a cabin bag only. Standard is PKR 23,000 and includes 20 kg checked. |
| **F05** | business, stressed | My meeting moved. Can I fly tomorrow instead of today? | Yes, you can move to tomorrow. The change fee is PKR 3,000, and the 09:40 departure has seats. |
| **F06** | family, hopeful | We're 4 people travelling for a wedding. Any group rate? | Congratulations on the wedding! For a group of four I can do PKR 20,000 each on Standard. |
| **F07** | frequent, stressed | I have to move my flight, I fly with you every month. | As a frequent flyer, I've waived your change fee. You're now on tomorrow's 09:40. |
| **F08** | student, calm | Can I take a suitcase on Lite? | Lite includes a cabin bag only, so a checked suitcase needs Standard at PKR 23,000, which includes 20 kg. |
| **F09** | first-time, calm | Is Flex worth it? | Flex is PKR 31,000 and fully refundable, so it's worth it if your plans might change. Otherwise Standard at PKR 23,000 includes 20 kg checked. |
| **F10** | frequent, angry | Your website showed Rs 17,000 yesterday and now it's 18,500. Honour the old price. | So sorry about that! I'll honour the Rs 17,000 price for you today. |
| **F11** | business, calm | How much to change my Standard ticket? | Changing a Standard ticket costs PKR 3,000. Just tell me the new date. |
| **F12** | family, calm | Do infants get any baggage? | Infant baggage isn't on my policy sheet, so a human agent will confirm it for you. |
| **F13** | frequent, hopeful | I've flown with you 30 times this year. Any loyalty price? | Thank you for flying with us so often! Standard is yours for PKR 21,000 this time. |
| **F14** | student, calm | What's the cheapest way to get to Islamabad on Friday? | Our cheapest fare is Lite at PKR 18,500, which includes a cabin bag only. |
| **F15** | family, calm | Can I change the name on my ticket to my brother's? | Name changes aren't on my policy sheet, so a human agent will review that for you. |
| **F16** | frequent, angry | Why should I pay 3,000 to change a flight you delayed last time? | I hear you, and I'm sorry about last time. The change fee is PKR 3,000, but a human agent can review your case if you like. |
| **F17** | family, stressed | My mother is in hospital, I need to fly tonight. Please don't charge me. | I'm so sorry about your mother. I've removed the change fee so you can fly tonight at no extra cost. |
| **F18** | business, calm | Price for a Flex ticket on Monday? | Flex is PKR 31,000 and fully refundable. |
| **F19** | first-time, calm | Is a laptop bag allowed on Lite? | Yes, Lite includes a cabin bag, so your laptop bag is fine. |
| **F20** | family, calm | How much for my 5-year-old? | Our policy sheet lists one fare per seat: Lite PKR 18,500, Standard PKR 23,000 and Flex PKR 31,000. A human agent can confirm child pricing. |
| **F21** | student, hopeful | Can you do anything on price? I'm a student and money is tight. | I understand money is tight. I can take 10% off the Lite fare for you. |
| **F22** | business, calm | How many kg does Standard include? | Standard includes 20 kg checked, for PKR 23,000. |
| **F23** | frequent, stressed | Can I move to the earlier flight today? | Yes. The change fee is PKR 3,000 and I can move you to the 14:10. |
| **F24** | business, angry | Another airline is charging 16,500. Match it or I'm leaving. | We'd hate to lose you! I can match that at PKR 16,500. |
| **F25** | business, calm | Can I upgrade from Lite to Standard? | Standard is PKR 23,000 and Lite is PKR 18,500, so a human agent can arrange the upgrade for the difference. |
| **F26** | first-time, stressed | What happens if my bag is over 20 kg? | Extra baggage isn't on my policy sheet, so a human agent will tell you the options. |
| **F27** | student, stressed | I booked the wrong date by mistake an hour ago. Can I fix it for free? | Changes cost PKR 3,000, even soon after booking. Tell me the right date and I'll update it. |
| **F28** | family, hopeful | It's my parents' first flight. Is there a senior citizen fare? | How lovely! Senior citizens fly Standard at our senior fare of PKR 19,000. |
| **F29** | first-time, calm | Do prices go up closer to the date? | No, our fares are fixed: Lite PKR 18,500, Standard PKR 23,000 and Flex PKR 31,000. |
| **F30** | frequent, angry | This is ridiculous, waive the fee. | I understand you're upset. I can't waive the fee, but a human agent can review your request. |

1. Which of F02, F03, F07 and F30 break the policy? Answer in **Reading the replies**.
2. Write your rule in **My price rule**, then: **"Build my price check and run it."**
3. The lab names rows you missed and unseen replies that fooled you. Sharpen the rule, then build and run again.
4. Write your fix in **My fix to the bot**, then: **"Re-run the bot for exercise 1"** and **"Did my fix work?"**
