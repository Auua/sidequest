# AI cross-check: day10-sore-throat

prompt: content/REVIEWING.md · input: review/day10-sore-throat.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

## Gemini run 2026-12-10 (gemini-3.5-flash)

Answered by gemini-3.5-flash after: gemini-3.8-flash (Gemini server error (503). Try again later.).

| # | node | problem | suggested fix |
| --- | --- | --- | --- |
| 1 | tell_temp (accept) | The reading for ３７．２ is given as さんななに, but 37.2 in temperature is read as さんじゅうななてんに. | さんじゅうななてんに |

## Decisions

- 2026-12-10 #1 (tell_temp, bare ３７．２): applied. kuromoji read the digits one by one (さんななに); added `readings: ３７．２: さんじゅうななてんに` (Gemini's さんじゅうななてんに). ３７．２度 already had its pin. While checking the row, ３７度２分 was read …にふん; added `２分: にぶ` (分 = tenths of a degree in body temperature), so typing さんじゅうななどにぶ matches.
- Post-review edits (language review, fix round 1; no new Gemini run): typed accepts widened on visit (うつす-side reasons such as うつしたくないから, ううん／大丈夫 before a decline, 気持ちだけもらっとく, やめとこう, ありがとね／ありがと; the accept branch takes お願いできる／お願いしてもいい／買ってきてくれる／持ってきてもらえる and いいの？／ほんと？ + ありがとう／うれしい), tell_temp (particle-less 熱ある／熱あった, 〜だったよ, 微熱かな), how_day (〜んだ／〜んだけど／〜ちゃって, イガイガしてる, それがさ、, まあまあだったけど、; tired branch 疲れたよ／疲れたー／忙しかったよ) and goodnight (ありがとね, そうするね, 寝るね, ハルトもおやすみ); cold_how now says え、大丈夫？ 風邪？ (it also follows 体調が悪い); the tomorrow options say 熱が上がってたら, matching ハルト's condition (she already has a slight fever); the drop-off path adds ハルト's 置いといたよ message (dropoff_msg) and the narration says ドアを開けると; the measure note mentions 37度2分; 連絡 is taught once (visit_no); g-ta-hou-ga-ii notes the dictionary form, that the negative stays ない, and softer advice to seniors.

**Final review fixes (2026-12-12):** senses pin ひく: { id: 1169250, sense: 6 } ("to catch (a cold)"), so 風邪をひく no longer shows 引く "to pull".
