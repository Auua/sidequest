# AI cross-check: day5-bonenkai-signup

prompt: content/REVIEWING.md · input: review/day5-bonenkai-signup.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

## Gemini run 2026-12-05 (gemini-3.8-flash)

| # | node | problem | suggested fix |
| --- | --- | --- | --- |
| 1 | sheet | In 読み, '19時〜21時' retains digits as '19じ21じ', and '○か×' is dropped entirely resulting in 'なまえのよこにかをかいてください'. | かいはつぶぼうねんかいのおしらせことしもいちねんおつかれさまでしたぼうねんかいをかきのとおりおこないますにちじじゅうにがつじゅうはちにちきんじゅうくじにじゅういちじばしょえきまえのいざかやまるやえきからあるいてさんぷんかいひごせんえんとうじつかんじがあつめますしゅっけつじゅうにがつじゅういちにちきんまでになまえのよこにまるかばつをかいてくださいかんじたなかやまもとたなか{player} |
| 2 | mark | In 読み, '○' is omitted, reading 'よこにをかいた' instead of 'よこにまるをかいた'. | じぶんのなまえのよこにまるをかいたぶちょうのらんはまだあいている |
| 3 | tanaka_back | In 読み, '○' is omitted, reading 'あだね' instead of 'あまるだね'. | {player}さんしゅっけつひょうかいてくれたあまるだねありがとう |
| 4 | pass_intro (accept, branch 1) | The reading for '来られるそうです' is incorrectly generated as 'きたられるそうです' instead of 'こられるそうです'. | こられるそうです |
| 5 | pass_attend (accept) | The reading for '来られるそうです' is incorrectly generated as 'きたられるそうです' instead of 'こられるそうです'. | こられるそうです |

## Decisions

Decided by the implementer (Claude).

### Gemini run 2026-12-05 (gemini-3.8-flash)
- #1 Applied in part: `readings:` pins 19時 → じゅうくじ and 21時 → にじゅういちじ (the export now reads きんじゅうくじにじゅういちじ). Not applied for ○／×: they are symbols, not words; they get no furigana and are never typed, so the reading column simply skips them (as ✔／□ in day4-ticket-split).
- #2, #3 Not applied: the same ○ symbol; no furigana is wanted over it.
- #4, #5 Applied: `readings:` pin 来られる → こられる. The test now types ぶちょうはこられるそうです in kana and it is accepted.
- Own native-editor pass before the run: 12月 was read 12つき, 4,000円／5,000円 split into 4／,／000 and 行ってらっしゃいませ was read おこなって… (all fixed with `readings:` pins); 会費 and 幹事 got authored glosses (JMdict's first senses were "membership fee" and "executive secretary"); ①② in a hint became 一つ目／二つ目. The brief's suggested message (部長 asking 田中先輩 for 一言 before the 乾杯) was replaced by the fee message, because day 16 has 部長 asking the player for the toast.
