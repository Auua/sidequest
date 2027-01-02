# Review: day47-dondo

## Author notes

Written by the implementer (Claude, Opus, agent E), 2026-12-23. No Gemini in Build 7; the controller adds the language review.

- Sources: all lines authored (no Tatoeba sentence fits a どんど焼き scene; none has どんど焼き, しめ飾り, 無病息災 or 書き初め).
- Scene: Fri 15 Jan (小正月), 夕方 after work, 駅の近くの神社 (`town-shrine`, station away slot). Kept to the day-47 news (controller note): the fire was lit at 夕方四時 (by the 神主: おつけになった); 佐藤さん came at four, went home for the mochi and came back. She brought the small しめ飾り from her front door (new canon: hung at the year end; it has a little plastic mandarin), having seen a poster at the station. 神社の人 (walk-on, literal label): お持ちになった方は…; plastic and wire off. put (choice; slip: in as it is, paper bag and all → put_again with the two others; asking → staff_check, a box for what is taken off) → straw crackling → 書き初め (the higher the paper, the better the handwriting) → `omikuji_kept` true: 佐藤さん says a 吉 can stay in the wallet for the year → mochi on bamboo sticks (typed accept; a polite decline branches to offer_insist) → お焼きになる方は… → taste (both fine) → 佐藤さん has come every year since childhood (gathered bamboo as a child) → home together (sato +1).
- Grammar: review g-o-ni-naru (existing, day 38) on sato_kannushi, staff, staff_warn. No new targets (day 47's are in day47-appraisal). put_again shows ように言っていた (untaught; it repeats day47-appraisal's target).
- Readings/pins: merged どんど焼き, しめ飾り, 無病息災, 書き初め, きつね色; お送り (base 送る), 書け, 過ごせ; 二人 ふたり, 一口 ひとくち, 四時 よじ. Pins: 字 1315130 s2 (handwriting), 周り 1604290 s2, かざす 1634190 s2 (hold over a fire), しめ飾り authored gloss (JMdict's only sense is the act of decorating).
- Probe (real JMdict, /tmp/sidequest-day47-dondo, f-m): 42/42 after one round (added うれしい prefixes). Rejected on purpose: はい, いいえ, ごちそうさまでした, おいしいです, お餅をください, こんばんは, すみません, いいです (ambiguous), ありがとう (too casual to the older neighbour, as in day27-sato-mochi).
- validate warnings kept: しめ飾り (authored gloss), お気 (お気をつけください; reading right, not taught).
- Length: 25 nodes; 27 teach words in the quest, 25 on a path with the おみくじ line (offer_insist adds 遠慮 on the decline path).

## Claude review (2026-12-23)

Read in full; no changes. New canon kept: a small しめ飾り on her door at the year end. Set `review: ai-checked`.
