# Review: day54-milestone

prompt: content/REVIEWING.md · input: review/day54-milestone.md

No Gemini in Build 8 (Anna): the controller does the language review and records it with its decisions below.

## Author notes

Written by the implementer (Claude, agent E), 2026-12-23. All lines `source: authored`; the new grammar note's examples are Tatoeba sentences (g-okage-de: 178562, 116522, 11032323). Readings read line by line in the export; popup senses checked in the `(teach)` rows with the real JMdict.

- Scene: Fri 22 Jan, office 昼, all profiles (C). Ruling 1: the demo (Wed 20 Jan) went well with one change request, the holiday booking rule; she fixed it Thursday and asked 小林さん to check again this morning. His mail (document) after lunch: 問題は何もありませんでした, please go ahead with development on this screen. 部長: 森課長 phoned too, 喜ばれていた, and 森課長 will come to the February test (来られる). She leaves at 定時 (六時, day 25) as asked on day 50; 部長 remembers (月曜日の約束). The day-50 reason stays private (部長 says only いい週末を).
- Grammar: new g-okage-de (vault "おかげで・おかげだ (myonteinen syy)"; the brief's file name): okagesama, thanks, bucho_team, kohai_sent, bucho_suzuki, leave; typed okage_q (皆さんのおかげです). Review: g-ukemi-sonkei (bucho: 喜ばれていた, 来られる; 森課長 is the client), g-gimonshi-mo-nai (the packing quest's target, also here: kobayashi_mail 何もありませんでした, okagesama 何もしていない).
- Flags: reads `kohai_home` (day 51, ruling 3) with a fallback: sent → 鈴木さん credits 田中先輩's look at his list (抜けていたところが見つかりました; glad he went home); stayed → he stayed late every night, relieved; unset or other → kohai_plain (his tests all passed yesterday). All three rejoin at bucho_suzuki (無理はしないで、困ったら早めに相談するように). Sets none.
- Etiquette slip (reply_choice): 了解です！ in a mail to a client reads as light (hedged); reply_again offers the two polite replies. The option `en` ("Got it! Thanks.") is literal.
- Branches (R15): okage_q — おかげさまで (a set reply, correct) or crediting 部長 himself (部長のおかげです) → okagesama, where 部長 laughs it off (私は何もしていないよ… 頑張ったおかげだ); a plain thanks (ありがとうございます／恐れ入ります／恐縮です) → thanks, where 部長 credits the team (チームのおかげだね). Both skip bucho_team and rejoin at the kohai branch. A casual 皆さんのおかげだ／みんなのおかげ to 部長 is in no list (register; probed as rejected).
- Pins: 通る 1433030 s8 (pass a test), 抜ける 1478200 s1 (be missing), 進める s2 (proceed with work), 無理 s5 (work too hard). Readings: 一人 ひとり, 何て なんて, 来られる こられる (base 来る), OK おーけー, 早速, names. Kept warnings: OK, お忙しい (not taught).
- Probes (real JMdict, /tmp/sidequest-day54-milestone, not committed): 47 probes on okage_q, wrong ones included. First run 45/47 (お陰様で and 部長のおかげです missed); both added to the okagesama branch; final 47/47.
- Length: 26 nodes (3 are branch/end); 22 teach words on all paths together (17–18 on one path).

## Decisions

(controller's language review)

## Claude review (2026-12-23)

- `ok_line`: 「予約画面の設計は、これで完成だ。」 (the design is approved; development starts in February); hints follow.
- `okagesama`: 部長 says 僕 (as on days 37 and 47), not 私.
Set `review: ai-checked`.
