# AI cross-check: day7-100yen

prompt: content/REVIEWING.md · input: review/day7-100yen.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

## Gemini run 2026-12-05 (gemini-3.8-flash)

| # | node | problem | suggested fix |
| --- | --- | --- | --- |
| 1 | outside_cook | In the 読み column, ICカード is incorrectly read as いcかーど containing a Latin letter 'c' instead of the reading あいしーかーど. | Change いcかーど to あいしーかーど in 読み (or add override ICカード→あいしーかーど). |
| 2 | outside_stock | In the 読み column, ICカード is incorrectly read as いcかーど containing a Latin letter 'c' instead of the reading あいしーかーど. | Change いcかーど to あいしーかーど in 読み (or add override ICカード→あいしーかーど). |

## Decisions

- 2026-12-05 #1, #2 (outside_cook, outside_stock: ICカード read いcかーど): applied. Added the readings pin `ICカード: あいしーかーど` (as in day6-train); the export now reads あいしーかーど.
- Self-review after the run (native re-read of every line): the purpose line said 「ハルトがうちに来て、肉じゃがを作る」, which can read as him cooking; now 「ハルトがうちに来る。肉じゃがを作ってあげる約束だ。」 (note gains 「作ってあげる」). 駅前 was repeated in the first line (now 駅前まで来た。木には…), 「裏を見ると」 now says whose back (お皿の裏), and the clerk_where → chopsticks English no longer assumes the clerk is a woman. Cards checked in the export: 深め is no longer a teach word (JMdict has no entry and kuromoji reads it as 深める; the note explains it), and 助かる, 合わせる, 過ぎる, 送る, 用, 可, 代, ばかり are pinned to the scene's sense.
- Opus language review, round 1 (no new Gemini run): the teach words were cut to 21 (unused sense pins for 代, 合わせる, 過ぎる, 送る and ばかり removed), the chopsticks slip now goes to `chopsticks_again` (only the two sensible options), purpose_stock now says 「今日の午後は、少し時間がある。」, granny_intro now reads 「保存容器の棚の前で、おばあさんが…」, the granny_thanks hint was changed, the g-ichi 隣／横 explanation and the g-to-kaite-aru に（には） wording were changed, and more accepted answers were added (chopsticks_where, granny, register). The 値札に（は） prefixes have their own grid limited to the 書いてある／書かれている forms, so that 「値札に、330円です」 is not accepted.
