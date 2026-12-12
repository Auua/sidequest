# AI cross-check: day10-pair

prompt: content/REVIEWING.md · input: review/day10-pair.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

## Gemini run 2026-12-10 (gemini-3.5-flash)

Answered by gemini-3.5-flash after: gemini-3.8-flash (Gemini server error (503). Try again later.).

| # | node | problem | suggested fix |
| --- | --- | --- | --- |
| 1 | suzuki_task | The reading (読み) contains literal digits '2' and '3' instead of hiragana. | {player}さんよろしくおねがいしますきょうはでーたべーすのばっくあっぷのじかんをよなかのにじからさんじにかえるんですよね |
| 2 | suzuki_confess | The reading (読み) contains literal digit '2' instead of hiragana. | じつはきのうひとりでやってみたんですせっていふぁいるをひらいてじかんをなおしてそのままとじましたほぞんしますかってでたのでいいえをおしたんですけどけさみたらにじのままでした |
| 3 | manual | The reading (読み) contains digits, punctuation, and garbled romaji/latin text ('1。', 'ばcくp', 'こんf', '2') instead of clean hiragana. | てじゅんしょばっくあっぷのじかんをかえるいちさーばーにろぐいんするにせっていふぁいるばっくあっぷこんふをひらいてじかんをかえるさんほぞんしてとじるよんせっていをよみこみなおすごにだいめのさーばーでもおなじようにする |
| 4 | suzuki_types | The reading (読み) contains literal digits '2' and '3' instead of hiragana. | わかりましたろぐいんしてふぁいるをひらいてにじをさんじにかえてできましたじゃあとじますね |
| 5 | swap | The reading (読み) contains literal digits '1' and '2' instead of hiragana. | すずきさんがほぞんしてとじてせっていをよみこみなおしたいちだいめはおわりつぎはこうたいしてにだいめはわたしがうつすずきさんはとなりでてじゅんしょをよんでくれている |
| 6 | suzuki_catch | The reading (読み) contains literal numbers ('13:00', '3', '03:00') instead of hiragana. | あれ{player}さんそこじゅうさんじになっていませんかよなかのさんじならさんじだとおもいます |
| 7 | report | The reading (読み) contains literal digit '2' instead of hiragana. | にだいともぶじにおわったすずきさんのおかげでたすかったこともたなかせんぱいにつたえよう |
| 8 | throat | The reading for 一口 (a sip of tea) is ひとくち, not いちくち. | せきにもどっておちゃをひとくちのんだきょうはなんだかのどがすこしかわくきがする |

## Decisions

- 2026-12-10 #1, #2, #4, #5, #6, #7 (digits in the reading row): not applied. Digits are left as written by design (AUTHORING "News items", the same in every quest and news file): 2時, 3時, 13:00, 03:00, 1台目／2台目 and the step numbers show as digits, and the counter after them carries the word. Typed answers with digits match kana and kanji numbers automatically (Task 2).
- 2026-12-10 #3 (manual): applied in part. The Latin file name （backup.conf） tokenized into garbled readings (ばcくp, こんf); removed it from the document and from hints.en (設定ファイル is enough for the scene). The step digits stay, as in #1.
- 2026-12-10 #8 (throat): applied. 一口 was read いちくち; added `readings: 一口: ひとくち`.
- Post-review edits (language review, fix round 1; no new Gemini run): typed accepts widened on cause, roles (私から打ちます → me_first), ask_how, stop, thank (past-tense ありがとうございました) and report (grids); suzuki_confess now practises on the test server (day-9 canon: he knew nothing about servers yet); suzuki_sorry restates 保存しないで閉じちゃいました; me_first_ok adds her agreement on the branch path; suzuki_modest uses 教えていただきました; the throat line says のどが少しイガイガする; suzuki_task en and the tanaka_decline／manual notes fixed; g-te-ageru (doer scope, てさしあげましょうか) and g-te-naide (sequence vs manner, ないで vs なくて, "instead of") updated.
