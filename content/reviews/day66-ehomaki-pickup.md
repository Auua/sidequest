# Review: day66-ehomaki-pickup

prompt: content/REVIEWING.md · input: review/day66-ehomaki-pickup.md

No Gemini in Build 10: the controller does the language review and records it with its decisions below.

## Author notes

- All lines authored. Follows day61-ehomaki exactly: pickup after work on the 3rd (she arrives 七時二十分, after the poster's 十九時; the clerk keeps it in the back fridge), the 控え in her wallet, 恵方 北北西, the clerk's いい一年になりますように.
- Flags read with fallbacks: ehomaki_kind (seafood, else classic) × ehomaki_size (whole, else half) → four clerk lines; ehomaki_wish → work / family / year / haruto (f-m only value) / wish_none (unset). Every wish line has ますように (inner narration), so the review point holds on every path.
- wish_family mentions 母's happy voice on the phone yesterday (ruling 2: day65-mama-birthday, she phones at night, 母 delighted); adjust if day 65 differs.
- wish_haruto (f-m only through the flag) mentions meeting his parents (day 63/64 canon: proposed, not fixed).
- pickup_q: target 予約していた恵方巻を受け取りに来ました, with 取りに来ました／もらいに来ました／の受け取りをお願いします／予約していた者です, and with 控えです before or after. Rejected: はい, 恵方巻をください, 恵方巻を予約したいです／予約します, 控えです alone, こんばんは.
- Pins: 控え sense 3, 定番, のぼり (幟), 戻る sense 2, 消す sense 2, 一息 sense 3.
- Probe (real JMdict): pickup_q 40 answers, 40/40 as intended.

## Claude review (2026-12-24)

Read in full; no changes. Set `review: ai-checked`.
