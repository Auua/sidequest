# Review: day52-demo

prompt: content/REVIEWING.md · input: review/day52-demo.md

No Gemini in Build 8 (Anna): the controller does the language review and records it with its decisions below.

## Author notes

Written by the implementer (Claude, agent D), 2026-12-23. All lines `source: authored`; the grammar notes' examples are Tatoeba sentences (g-dake-da: 2413217, 220872, 231888; g-wa-dou-deshou-ka: 172144, 235484, 3371910). Readings read line by line in the export; popup senses checked in the `(teach)` rows with the real JMdict.

- Scene: Wed 20 Jan, office 昼, all profiles (C T). Ruling 1: the demo, moved up a week on day 50, held in person in the 会議室 at 一時 (森課長, 小林さん; 部長 and 田中先輩 attend). It works; one change request: the showroom keeps 十一時–五時 on 祝日 (day 44 made holidays bookable; nobody mentioned shorter hours). 小林さん checks the fix on Fri 22 Jan in the morning (feeds day 54's milestone).
- Grammar: new g-dake-da (tanaka_calm 見せるだけだよ, tanaka_color あとは色を変えるだけです, dake_plain, mori_easy それだけでいいんですね, tanaka_fix; typed dake_q 名前と電話番号を入れるだけでいいです) and g-wa-dou-deshou-ka (mori_holiday 祝日の予約はどうでしょうか, when_other; typed when_q 金曜日はどうでしょうか). Review: g-tokoro-desu (ready_choice, both options; grammar on the choice, which has text), g-koto-ni-suru (bucho_close ご確認いただくことにいたしましょう).
- Etiquette slip (reply): "but that wasn't in your requirements" in front of the client; hedged; reply_again offers the two good answers with 失礼いたしました.
- Branches (R15): dake_q — the same explanation without だけ (〜ればいいです／入れてください／入力していただきます) → dake_plain (田中先輩 models だけでいい); when_q — another day (木曜日, 明日, 来週, 月曜日…) → when_other (小林さん asks for Friday morning, when 森課長 can join). Plain だけ／だけだ／だけでいい to a client and casual 金曜日はどう are in no list (register).
- Pins: 映す 1588330 (to project), デモ s2 (giving a demo), 入力 s2 (data entry), 年配 s2 (elderly), 設定 s2 (settings), 枠 authored gloss "(booking) slot".
- Probes (real JMdict, /tmp/sidequest-day52-demo, not committed): 81 probes (41 dake_q, 40 when_q), wrong ones included. First run 74/81 (入力していただきます, 入れたらいいんです, どうでしょう without か; plain だけ forms reclassified as misses by design); after adding, 81/81. Also added 金曜日の午後／朝, 金曜, 金曜日にご確認いただけますか／お願いできますか.
- Length: 29 nodes; 20 teach words.

## Decisions

(controller's language review)

## Claude review (2026-12-23)

- 「一月に」 → 「先週」 in `holiday_show`, `after_choice`, `tanaka_end` (the demo is still in January; the holiday question was asked on day 44).
Set `review: ai-checked`.
