# Review: day30-shinkansen

## Author notes

Written by the implementer (Claude, Opus), 2026-12-23. No Gemini in Build 5; the controller adds the language review.

- Sources: ekiben_think is tatoeba:226822 (お昼は駅弁にしよう。), get_off_q tatoeba:901501 (降りますか？); grammar-note examples are Tatoeba (ids in the note comments). The rest is authored.
- Facts: Tue 29 Dec, the 十一時 train, 七号車, window seat, 二時十分 arrival (day28-packing). Ruling 1: return_day 30／31 opens with `changed` (母 phoned last night, おばあちゃん wanted to see her sooner, ticket moved to today, same train). Slot `if: { flag: return_day, notEquals: 28 }` skips the quest on 28. Today is the peak of the homecoming rush (news headline; no wording depended on). The LINE to 母 follows day 3 (新幹線に乗ったら連絡してね). New canon: the woman in the next (aisle) seat is going to see her son, whose family lives in London (nine-hour time difference); the phone battery died on the train (so she asked the time).
- Grammar: g-ni-noru-wo-oriru (new, vault "Nに入ります・Nを出ます (sisään ja ulos)") on board, depart, tunnel, off; g-ima-nanji (new, vault "今何時ですか (kellonaika)") on ask_time and london_time (ロンドンは今…). Review: g-tochuu (食べている途中で), g-te-shimau (寝てしまった).
- Etiquette: asking the person behind before reclining (hedged; slip's en literal); recline_again offers only the two others.
- Typed: line_mama takes 新幹線に乗った in casual forms and 出た／出発した (same message); ask_time takes polite time questions (今は／ごろ／くらい／でしょうか／教えていただけますか); the casual 今何時？ is out (register to a stranger). get_off_q takes 降ります／次で降ります／次です and asking to be let past; bare はい and the plain 降りる are out.
- Probe (real JMdict, /tmp/sidequest-day30-shinkansen, f-m): 122/122 as intended after one widening round.
- validate warnings kept (header comment): merged times and car number, LINE, 本当は, 会える, せる (etiquette text).
- Length: 26 nodes; 23 teach words (22 on a 29 path).

## Claude review (2026-12-23)

Read in full; no changes. Times check out (一時半 + 40 min = 二時十分; London is 9 h behind in winter: 四時半). Set `review: ai-checked`.
