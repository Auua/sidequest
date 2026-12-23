# Review: day42-oshiruko

prompt: content/REVIEWING.md · input: review/day42-oshiruko.md

No Gemini in Build 6 (Anna): the controller does the language review and records it with its decisions below.

## Author notes

Written by the implementer (Claude, agent G), 2026-12-23. All lines `source: authored`; the grammar note's examples are Tatoeba sentences (84946, 84180, 90671). 読み in the export read line by line; popup senses checked in the `(teach)` rows with the real JMdict.

- Scene: Sun 10 Jan, home 昼, all profiles. 佐藤さん's 鏡開き and お汁粉 next door, with 山口さん. 鏡開き's date: JMdict and common practice say the 11th; 佐藤さん does it a day early because the 11th is a Monday (keeps the plan's "鏡開き Sun 10 Jan" and the real custom both true). If the day-42 news (not in this tree) says 鏡開き is "today" everywhere, the two still fit (a family choice).
- The day-27 お餅: a choice to bring the frozen ones (flag `brought_mochi`), which 佐藤さん grills into the お汁粉 (branch has_mochi).
- Grammar: new target g-sa-meishi (vault "Adjさ (adjektiivista substantiivi)"): katasa 固さ, eat 甘さ／寒さ／温かさ, taste_q, sato_glad 甘さ, size 大きさ. 甘さ and 温かさ have no JMdict headword: merged by `readings:` and given authored glosses (validate warns "not in dictionary"; justified in the header).
- Etiquette slip (greet): 良いお年を to 山口さん in January; hedged note on あけましておめでとう until about mid-January.
- Branch (R15): taste_q — "a little too sweet" → sweet_salt (塩昆布), then rejoins. thanks_q has one direction; bare ごちそうさま／ありがとう rejected as casual to the older neighbour (as day27-sato-mochi), ごちそうさまです and ありがとうございました accepted.
- Pins: 鏡開き s1 (not the sake cask), 割る s3 + reading わる (kuromoji read われる), 合う s2, 迷う s2, 楽しみ s2, 縁起 s1, 小豆 あずき.
- Set-up for day42-cut-finger: 佐藤さん brings the leftover お汁粉 at 夕方.
- Probes (real JMdict, /tmp/sidequest-day42-oshiruko, not committed): 86 probes (taste_q 46, thanks_q 40); first run 51/52, then 78/86 after widening the list; final 86/86. Added: 全然甘すぎないです, いえいえ、, casual おいしい／大丈夫／甘さがちょうどいい, ちょっと甘すぎるかもしれません, どうも、, お汁粉、おいしかったです.
- Length: 25 nodes; 24 teach words (several carried: お餅, 冷凍庫, 固い, 包丁, 迷う, 楽しみ).

## Decisions

(controller's language review)

## Claude review (2026-12-23)

Read in full; no changes. 佐藤さん's casual-feminine register matches day 27; 鏡開き a day early (Mon 11 Jan is a work day) agrees with the day-42 news. The 甘さ answers allow short reactions while the thank-you wants ごちそうさまでした: kept (a taste reaction vs a set phrase). Set `review: ai-checked`.
