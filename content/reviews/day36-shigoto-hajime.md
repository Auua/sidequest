# Review: day36-shigoto-hajime

## Author notes

Written by the implementer (Claude, Opus, agent C), 2026-12-23. No Gemini in Build 6; the controller adds the language review.

- Sources: all lines authored. Grammar-note examples (g-o-suru): tatoeba:999924, 11571074, 175881, plus one authored line.
- Scene: Mon 4 Jan, 朝, office. 田中先輩's greeting (良いお年を was only last week; thanks for the 年賀状) → typed greeting back. 部長 carries in a box of paper (the year's 予定表 and his 年頭の挨拶): offer choice (お持ちします／お持ちしましょうか; 持ってあげましょうか is the slip → offer_again with the two good options). She hands out one copy each (typed: お配りします; plain 配ります／承知しました also correct and accepted). The 年頭の挨拶 as a document, 部長's short words (from tomorrow a talk with each person about this year's goals → day37-goals), the 大川商事 kickoff Wed 十時 (ruling 1) → typed offer to book the room (お取りします／予約しておきます); the big room 十時–十二時, booked (お取りしました). 鈴木さん: his first-ever 年賀状 arrived? (choice, both fine). Close: お土産 at lunch (day36-omiyage).
- お～する taught on three lines: carried, hand_done, room_booked.
- Choices: casual あけましておめでとう to 田中先輩 is rejected (a junior uses ございます to a senior; hints steer); a reviewer may want it accepted. 部長's handout mentions December's outage put right the same day (day 15) and the 大川商事 project "this week", without naming 森課長 (day 38 introduces him).
- Pins: 一部 1166180 s2 (copy), 取る 1326980 s10 (reserve), 年頭 1582880 s1, 目標 1535650, 束 1404450, 届く 1457200 s2, 挨拶 1151120 s2 (speech). Readings: 一人 ひとり, 何でも なんでも, 良いお年を merged.
- Probe (real JMdict, /tmp/sidequest-day36-shigoto-hajime, f-m): 123/123 as intended (greet_back 40, hand_out 42, room 41). Rejected on purpose: あけましておめでとう, あけおめ, ことよろ, 今年もよろしく, 良いお年を (greet_back); 配ってください, お配りください, 配ってあげます, わかった (hand_out); 予約してください, 取ってあげます, わかりました, 私がやる (room).
- validate warnings kept: 一月四日, 令和九年 (merged dates, not taught), せる in 聞かせて.
- Length: 20 nodes; 19 teach words on every path.

## Claude review (2026-12-23)

- `hand_done`: narration 「配った」 (humble お配りする belongs in speech to 部長, not in her own narration).
- Kept: a casual あけましておめでとう to 田中先輩 at work is rejected (a senior at the office).
Set `review: ai-checked`.
