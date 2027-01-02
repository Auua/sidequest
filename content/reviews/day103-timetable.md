# Review: day103-timetable

prompt: content/REVIEWING.md · input: review/day103-timetable.md

No Gemini in Build 15: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles, town station 夜 (ruling 6; D). Fri 12 Mar. 15 nodes (incl. end), 22 teach words. The slot has no `away` (a town-station scene, as day 40); the validator warning is noted in day103.yaml.
- Sources: all quest lines authored (station notices); g-goto-ni's examples are verbatim Tatoeba (89844, 100972, 122929).
- Grammar: g-goto-ni (new, vault "～ごとに (joka, kunkin)"): poster 五分ごとに／八分ごと／十五分ごと, ekiin 時刻は駅ごとに違います, table 五分ごと, ekiin_bye 五分ごとに.
- News (day 103, known fact): new timetables from Sat 13 Mar, some morning trains every five minutes. My details (new canon): 七時〜九時 every five (was eight), 昼・夜 every fifteen (unchanged); her usual weekday train was the 八時十二分 上り (中央駅方面), from Monday the 八時十分. If the news gives other numbers, the poster should follow it.
- Etiquette: stopping right in front of the gates at a busy time → where_slip (a 会社員: ちょっと通ります) → where_again.
- Typed: which_q (八時十分 forms → plan; 八時五分 → early_ok; 八時十五分 → late_hmm; both rejoin at plan). kuromoji makes 分の one token, so 八時十分の etc. are merged by readings: (the kana then reads じゅっぷんの); that loses the digit expansion before の, so digit spellings before の are listed as plain accepts.
- Probe (real JMdict, /tmp/sidequest-e): 49 answers, all as intended (incl. 8時10分, ８時１０分の電車に乗ります, はちじじゅっぷんのでんしゃにのります; 八時十二分, 八時, 九時 rejected).
- Pins/readings: ダイヤ 2855660 (railway schedule), 上り sense 2 (up-train), 改札 sense 2 (ticket gate), 一本 authored gloss, 時刻表 and 一本 merged, 八分 はっぷん.

## Claude review (2026-12-24)

Read in full; no changes. Set `review: ai-checked`.
