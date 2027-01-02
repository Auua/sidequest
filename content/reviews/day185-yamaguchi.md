# Review: day185-yamaguchi

prompt: content/REVIEWING.md · input: review/day185-yamaguchi.md

No Gemini in Build 27: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; home 夜 (ruling 4; C). 20 nodes, 16 teach words, no variants (the player is polite to 山口さん; no casual first person). No typed answers (the plan row is C).
- Choices made for ruling 4: the unclaimed umbrella is a long navy one (the same colour as the player's, which is why 山口さん asks) with a plastic handle and no name; not the player's, not 山口さん's, not 佐藤さん's (flowery). Whose it is stays open: 山口さん tapes a note (「この傘は、どなたのですか？…２０５　山口」). The flyer 「夏の読書リスト」 from Thu 1 July, by age plus adults; 山口さん helped choose (the primary-school list). Her three adult picks are invented titles (『夏休みの地図』, 『ひとり旅の朝ごはん』, 『川の音を聞く』).
- Slip: c_borrow option 3 (山口さん、図書館で借りてきてもらえませんか) → 山口さん: loans go on your own card; a card takes five minutes → c_borrow_again. Different from day 171's slip (a loan umbrella needn't be returned).
- Targets: g-no-mono on yama_hi (この傘、{player}さんのですか), yama_mine ({player}さんのは、持ち手が木だものね。私のでもないし、佐藤さんのでもないの。佐藤さんのは、花柄だから), yama_note (「この傘は、どなたのですか」). New situation vs day65 (the office fridge). Review: g-dore on yama_list and yama_book; g-ichi on close (チラシの隣に).
- Pins: 持ち手 (authored gloss), 気になる 1221690/2 (merged; "to be interested in"), 決まり 1609660/1, 留める 1310670/6 ("to fasten"). Readings: ２０５ にまるご, 七月一日 しちがつついたち, 木曜日 もくようび, school years merged. validate warnings kept: 持ち手, ２０５, 七月一日, 一・二年生 etc., 三冊／十冊, せる／作れる (hints only).
- Sources: all authored (tatoeba:218207 これは誰の傘ですか uses の＋N, not the target).
- Probe: none (no input nodes).

## Claude review (2026-12-27)

Read in full; g-no-mono (私のじゃありません／佐藤さんのでもない／どなたのですか) natural; the name tape and the 『梅雨の本』 flyer agree with canon 171–172; 山口さん is in ２０５ (canon). The umbrella's owner is left open. No changes. Set `review: ai-checked`.
