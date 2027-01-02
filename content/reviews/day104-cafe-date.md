# Review: day104-cafe-date

prompt: content/REVIEWING.md · input: review/day104-cafe-date.md

No Gemini in Build 15: the controller does the language review and records it with its decisions below.

## Author notes

- f-m only, station `away: cafe` 昼 (ruling 7; C). Sat 13 Mar: the new timetable (day 103 poster, from today) makes ハルト five minutes late; 別に怒ってない or 全然; drinks (he buys | she buys this time, since he did on day 48); 田中先輩's last day yesterday and her move today (movers this morning; 横浜支社 from Monday, ruling 1); April (担当); 部長's White Day sweets (ruling 6); the White Day tease (期待してて from day 77); he keeps the gift secret and asks her to keep tomorrow's 昼 free (time and place not named, so day105-white-day can set them); leaving the cups in a self-service cafe is the slip. Ends pointing to the coin laundry. 30 nodes (the limit), 22 teach words.
- Grammar: g-betsuni-nai (new note, vault "別に～ない (ei erityisesti)"; examples tatoeba 2350869, 3589649, 203278, 10987774 verbatim): h_relief_betsu, h_smile, h_hide (every path). Ruling 9: also taught in day104-laundry (all profiles).
- Typed node expect_q and probe (real JMdict, script /tmp/sidequest-day104/, not committed): 46/46 as intended. 別に期待してない／別に何も期待してない／別に何もいらない／別に期待なんかしてない with ええ・えー・ふーん・覚えてるけど openers, kana → h_smile; honest 楽しみにしてる／期待してる／すごく楽しみ → h_honest; 期待してない without 別に (still a correct tease) → h_smile_plain (ハルト quotes it without 別に). Misses: うん, 覚えてる, a bare 別に, 別に怒ってないよ, 忘れた, 別に期待しない (wrong tense for the feeling), ふーん、別に期待してないし (し-ending not listed; the reviewer may add it), ええ、別に期待してないわ (わ not stripped).
- Etiquette: cups option 3 「このままでいいよね。行こう。」 → cups_again (two ways of taking them back).
- Pins: ダイヤ 2855660/1 (railway schedule, not diamond), 空ける 1202450/9 (make time), 甘える 1213440/2 (お言葉に甘えて), お楽しみ 2453510/2; authored gloss 返却口 (JMdict has only the coin-return slot). Readings: 時刻表 and お楽しみ merged, 返却口, 引っ越し屋, 支社, 何て なんて, 笑 わら.
- Canon used: day 13/48 (self-service cafe, menu), day 77 (期待してて), day 90 (担当 from April), rulings 1 and 6. Assumed from parallel quests: day 103 (中村さん cried at the 挨拶; her desk cleared; 部長's White Day sweets; the timetable poster). New canon in docs/canon.md "Day 104 cafe date (f-m)".
- Warnings kept (commented): ハルト; 本当は (hints only).

## Claude review (2026-12-24)

- `movers`: 月曜日から → 四月から (canon day 82: 田中先輩 is at the 横浜支社 from 1 April); test and canon updated.
Set `review: ai-checked`.
