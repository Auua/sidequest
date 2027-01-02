# Review: day226-shinkansen-book

prompt: content/REVIEWING.md · input: review/day226-shinkansen-book.md

No Gemini in Build 33: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; office 朝, Tue 13 July, rain; news 226 headline only (指定席、発売初日に混雑). 26 nodes, no variants (the player polite to all; no first person). Two typed nodes.
- **The booking (controller ruling, Review Focus 1):** her phone stays in the drawer during the 朝会 (canon 224); 部長 closes with tomorrow's 二時 打ち合わせ with 松田さん (canon 218). Leaving the room she asks 藤井さん the time: 十時十六分. At her desk the app (unnamed; logged in last night): 13 Aug 下り, only the 九時十二分 △; car 7 window seats (A, E) all grey; three aisle seats (十二番Ｃ, 十五番Ｄ, 十八番Ｃ). She takes ７号車 十二番Ｃ, then the return Mon 16 Aug 十五時二十分発 (九号車 三番Ｄ, aisle — new canon). Confirmation: 九時十二分発 → 十二時二十二分着 (matches agent F's day 231 per the controller note); 十五時二十分発 → 十八時三十分着 (three hours ten, as canon 30/138). Done at 十時二十二分 (six minutes). She LINEs 母 at lunch; 父 is not told the time here (day 231).
- **Slip:** c_suzuki option 3, snapping 今は無理です！ at 鈴木さん, who came with a question about yesterday's test results → suzuki_slip → c_suzuki_again (two apologies with a reason/time). Etiquette note hedged. The close returns to his question.
- **Typed:** q_left (藤井さん: 通路側、あといくつですか) — 三つ／三席 with あと, だけ, しか…ない(です)／ありません, 残っています, あります, and prefixes あと／七号車に／通路側は; other numbers miss (the screen lists three). q_time (高橋さん: 何時のにしたんですか) — 九時十二分 with 発／の／の新幹線／にしました and はい、／十三日の／朝の／金曜日の／行きは／午前; branch 九時台 (kanji and digits) → takahashi_dai reads the time off her screen, then the same path. Probe (real JMdict, `scratch-c/probe.ts`, not committed): 80 cases × 4 profiles, 0 mismatches after adding しかないです, はい、, 午前 and digit 9時台 (digits, kana, 9:12, fillers, ね／よ all matched; 十時十二分, 九時, 十二時二十二分, 十五時二十分, 十二番, 窓側は三つ rejected).
- Targets (all-profile nodes, no variants; the test checks every profile):
  - g-ima-nanji: n_time (「藤井さん、今、何時ですか」), fujii_time (今ですか？ 十時十六分です). New vs day30/day189: a colleague in a rush.
  - g-ikutsu: n_ikutsu (通路側の席は、あといくつ残っているんだろう), q_left (通路側、あといくつですか). New vs day179/day69: seats on a booking screen.
  - g-wa-betsu-to-shite: n_betsu (窓側かどうかは別として、九時台に乗れれば、それでいい) — the plan's wording.
- 高橋さん: 三十分は待ちました recalls canon 137 (also g-ryou-wa, not taught here).
- Pins: 以上 1155120/5 (that's all), しまう 1305380/3 (put away), 引き出し 1601650/1 (noun guard); glosses 下り, 残りわずか, 残り時間. Readings: merged clock times, dates, car and seat numbers; 着 ちゃく.
- validate warnings kept: merged numbers (not taught), the glossed words, 乗れる／座れる, LINE, せる.
- Sources: authored (Tatoeba 125567/125568 通路側をお願いします don't fit an app).
- f-m: one seat (controller ruling); ハルト not mentioned.

## Claude review (2026-12-27)

Read in full. No changes. ７号車12番C, 九時十二分発→十二時二十二分着, agrees with day 231; return 十五時二十分発→十八時三十分着 ９号車３番D is new canon. Set `review: ai-checked`.
