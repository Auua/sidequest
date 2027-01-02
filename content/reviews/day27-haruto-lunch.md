# Review: day27-haruto-lunch

prompt: content/REVIEWING.md · input: review/day27-haruto-lunch.md

No Gemini in Build 4 (Anna, 2026-12-23): the controller does the language review and records it with its decisions below.

## Author notes

Written by the implementer (Claude, agent E), 2026-12-23. All lines `source: authored`; grammar-note examples are Tatoeba verbatim (2265662, 173501). 読み lines in the export read line by line; popup senses checked in the `(teach)` rows with the real JMdict.

- Scene: Sat 26 Dec, 駅前のファミレス (town building, location `famires`), f-m only, as agreed on day 21 and timed on day 26 (十二時). A weekend lunch menu so it doesn't repeat day 3's dinner menu; every lunch and dessert on it is orderable.
- Grammar: g-ni-suru (new, vault "Nにします (valinta, paatos)", N5): what_q (俺は日替わりにする, her typed 〜にする), what_plain, the polite 〜にします at order_q, dessert_q (プリンにしようかな, her typed 〜にする), dessert_no. The note separates it from 部屋をきれいにする (g-ku-suru, day27-osoji). Review: g-te-ita (待っていた).
- Branches (R15): what_q — 〜がいい／〜で／〜かな／a bare dish → what_plain (models それにしよう). order_q has one direction (にします／をお願いします／をください／で all accepted). dessert_q — plain → dessert_plain; a decline (私はいい／お腹いっぱい／いらない) → dessert_no. 大丈夫 at dessert_q is ambiguous and in no list.
- Grids checked for unnatural combinations: 私も＋にします and 私も＋にする were removed (私もお願いします is a plain answer).
- Pins: 気分 s1, 進む s3 "to make progress", 寄る s3 "to stop by", 無理 s5 "to try too hard", 一口 s1 (merged ひとくち), ご褒美 s2 "treat" (merged; kana ごほうび split), 日替わり authored gloss. Readings: （笑） わら (was えみ), 二人とも ふたり (was ににん), 寄っ base 寄る.
- Etiquette slip (want): 何でもいい; hedged note.
- Probes (real JMdict, /tmp/sidequest-day27-haruto-lunch, not committed): 74 probes (what_q 33, order_q 17, dessert_q 24), 74/74 as intended after one round (added にしよっかな, 私もチキン南蛮 to the plain branch, removed 私も＋にする/にします).
- Length: 23 nodes; 17 teach words.

## Decisions

(controller's language review)

## Controller language review (Claude, 2026-12-23; no Gemini)

Read every line, option, accept grid, variant and hint; checked flags and canon.

**Decisions:** none needed.
