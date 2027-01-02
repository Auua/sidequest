# Review: day45-back-pain

prompt: content/REVIEWING.md · input: review/day45-back-pain.md

No Gemini in Build 7 (Anna): the controller does the language review and records it with its decisions below.

## Author notes

Written by the implementer (Claude, agent D), 2026-12-23. All lines `source: authored`; the grammar notes' examples are Tatoeba sentences (g-yasui-nikui: 174624, 79985, 9805291; g-zurai: 12281023, 10768339, 8760315; g-gimi: 152952, 114679, 81467). 読み in the export read line by line; popup senses checked in the `(teach)` rows with the real JMdict.

- Scene: Wed 13 Jan, station away `clinic` 昼, all profiles (B T). 午後半休 (she worked the morning, said in arrive); the clinic's Wednesday-afternoon orthopaedics day (ruling 4). The 問診票 as on day 11 (now with her 診察券). Flu-peak waiting room ties to the day-45 news (outline; the news may not be merged yet, and the line only says flu is going around).
- Grammar: new g-yasui-nikui (vault "Vやすい・Vにくい (helppo, vaikea)"): doc_hard_reply 曲げにくくて, busy_reply かたくなりやすい, chair_q 座りやすい, advice 座りやすい椅子; typed in doc_hard and chair_q. New g-zurai (vault "Vづらい (vaikea, epamukava)"): arrive 寝づらい, doc_hard_reply 座りづらい／寝づらい; typed in doc_hard. New g-gimi (vault "～気味 (hieman, taipumus)"): diag 運動不足気味, busy_reply 疲れ気味; typed in doc_busy. Review: g-toki (form ③), g-nagara (called 見ながら). `npm run validate` with VAULT_DIR set reported 0 errors (vault ids found).
- Choice of にくい vs づらい: the doctor uses 曲げにくい (a movement that is physically hard) and 座りづらい／寝づらい (discomfort felt); the note explains the overlap. Accepts take both forms everywhere.
- Body map: one point node (body-back, `lower-back`).
- Flags: reads `gym_member` (true → gym_yes; false/unset → gym_no, worded so it is true on the false path too: あまり運動していない). Sets none.
- Etiquette slip (phone): taking a call in the waiting room; phone_again offers the two good options (outside / message to call back). Option en does not give it away.
- Pins: 腰 1288340 s1 (the first lookup picked 腰 "in an instant"), 湿布 1320510 (the first pick was "to cook inside"), ストレッチ s2, はやる s2, はく 履く s1 (so 履きにくい is credited), 押す s2. Readings fixed after reading the export: 白髪 しらが (was はくはつ), 何て なんて, 三十分 さんじゅっぷん, 二、三分 にさんぷん, 一日一回 いちにちいっかい, 一週間 いっしゅうかん (the kana answer いっしゅうかん… was missed before).
- Typed: reception (腰が痛くて…, 整形外科をお願いします), form_when (先週から／一週間ぐらい前から), doc_hard (the target forms plus plain correct ones such as 靴下をはくのが大変です, R15), doc_busy (疲れ気味です; はい、忙しいです is correct too and accepted), chair_q (いいえ、ちょっと座りにくいです…; はい、座りやすいです is rejected: arrive shows the old, hard chair). Plain-form answers to the doctor (靴下がはきにくい) are left out on purpose (polite register to a doctor).
- Probes (real JMdict, /tmp/sidequest-day45-back-pain, not committed): 200 probes (40 per input, wrong ones included); first run 196/200 (missed 見ていただけますか, kana いっしゅうかん…, 履きにくい, 疲れてます), all fixed; final 200/200.
- Length: 26 nodes; 24 teach words (carried: 問診票, 診察券's sibling 保険証 not re-taught).

## Decisions

(controller's language review)

## Claude review (2026-12-23)

Read in full; no changes. Set `review: ai-checked`.
