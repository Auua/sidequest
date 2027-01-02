# Review: day69-wrapping

prompt: content/REVIEWING.md · input: review/day69-wrapping.md

No Gemini in Build 10 (Anna): the controller does the language review and records it with its decisions below.

## Author notes

- All lines authored. g-ni-mieru examples: tatoeba 91940, 105859, 220051. The existing g-you-ni-mieru (〜ように見える) and g-mieru-kikoeru (can be seen) are different points; the note contrasts them.
- Nに／Adjく見える: big (小さく見える), clerk_small, look_echo (お店のチョコに見えます), clerk_agree (おいしそうに見えます, 手作りには見えません), ribbon (かわいく／大人っぽく見えます), tie and close (きれいに見える); typed in look_q (4 prefixes × 22 cores). A plain いいですね／かわいいです branches to look_echo.
- Same clerk as day 60; she asks whether the scarf made it (ruling 2: it did, 母 delighted). The colour is not named, so `mama_gift_color` is not read. News: boxes and bags selling well this week.
- Slip: opening a box on the shelf to put chocolate in (as day7-100yen: goods belong to the shop until paid). size_again offers only the two polite options.
- Sets `choco_ribbon` = red | brown (for later Valentine's quests). Prices add up: 220×2+165 = 605; f-m 220×3+165 = 825.
- f-m close originally used しまっておく; changed to 取っておく so the てしまう in clerk_small doesn't need a conflicting pin.
- Probe: look_q 44 answers, 44/44 as intended (rejected: はい, 見えます, 小さく／大きく見えます, わあ、かわいい without です is in no list).

## Claude review (2026-12-24)

Read in full; no changes. Set `review: ai-checked`.
