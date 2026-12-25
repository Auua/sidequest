# Review: day122-konbini

prompt: content/REVIEWING.md · input: review/day122-konbini.md

No Gemini in Build 18: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles, town konbini 夜 (ruling 6; T). The 花見 plates, cups and chopsticks (she pays, 中村さん repays from the 会費 against the receipt) and a welcome sweet for 藤井さん (sets `welcome_sweet`). 25 nodes, 22 teach words.
- Review grammar: g-wake-da (count: 一人二枚ぐらい使えるわけだ; close: 返してもらえるわけだ), g-sono-tame-ni (the shop's price notice: そのため、本日の夜は、棚の値札を…).
- Etiquette: queue_pick option 3 (going straight to the new till ahead of the elderly woman who was called) → queue_slip → queue_again.
- Typed: split_q (別々にお願いします and variants; a bare お願いします → branch together → she asks to split), point_q (持っていません／ないです／大丈夫です; 作れますか → branch clerk_app: the point card is an app now). She has no point card for this shop (day 1, day 4).
- Probe (real JMdict, scratch script, not committed): 58 answers, 0 mismatches after fixes. Added from the probe: 会計は／お会計は prefixes, 別々にお願いしたいんですが, bare 別々で／別々に, 持っていないんです, trailing 〜、すみません. Rejected as intended: はい, 一緒にお願いします, 別々 alone, 持っています, いいです (ambiguous).
- Prices are my choice (198 + 158 + 128 = 484 yen, tax included). The price-change notice (some prices change from 1 April) is my plausible addition.

## Claude review (2026-12-25)

Read in full; no changes. Set `review: ai-checked`.
