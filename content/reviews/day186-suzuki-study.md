# Review: day186-suzuki-study

prompt: content/REVIEWING.md · input: review/day186-suzuki-study.md

No Gemini in Build 27: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; office 昼 (ruling 5; C T). 19 nodes, 20 teach words, no variants (the player is polite to 鈴木さん, as in day 180, and to 高橋さん; no casual first person).
- Choices made for ruling 5: sixteen days (3 → 19 June); twelve chapters left, one a day from today with security first → done Mon 14 June; 15–17 June the wrong questions again; cards every morning on the train; Fri 18 June nothing new, early to bed. 高橋さん's 大阪 story avoids 落ちる (day 180's taboo) and only says his head wouldn't work after studying till 三時.
- Slip: c_advice option 3 (高橋さんに、毎日一時間、教えてもらえばいいですよ) → 高橋さん: 勝手に決めんといてくださいよ, five questions at lunch at most → c_advice_again (the two own ideas, with すみません、高橋さん).
- Targets: g-tara-ii-desuka on suzuki_16 (どうしたらいいですか), suzuki_where (何から始めたらいいでしょうか), suzuki_eve (前の日は、何をしたらいいですか — he answers himself). g-you-ni-mokuteki on suzuki_cards (忘れないように、毎朝、電車で全部見ます), takahashi_eve (当日あわてないように — standard ない form inside his Kansai line, so the pattern is the note's), suzuki_eve (寝坊しないように), close (いつでも見られるように). New situations vs day11 (clinic), day142 (mail), day26 (gloves), day33 (おせち).
- Typed days_q: 十六日 with あと／ちょうど, です, 間, あります／しかありません／しかない／もあります; 二週間と二日, 二週間（ちょっと）. 十五日／十七日 (counting with or without today) branch to suzuki_count, which rejoins. 二週間 is accepted as a natural rounding (he answers with the exact count).
- Pins: 回る 1604300/7 (頭が回る: "to function"), 引く 1169250/10 ("to subtract"). Readings: 十九日 じゅうくにち, 十四日 じゅうよっか, 十二章, 一章 いっしょう, 早よ はよ, 当日 とうじつ, weekdays in the plan written out (（月曜日）). validate warnings kept: 六月三日, 十六日間, 一章／十二章, 五問, せる／手伝える (hints only).
- Sources: all authored (Tatoeba's 忘れないように sentences are about letters and papers).
- Probe (real JMdict, f-m and m-m): days_q 51 inputs × 2 profiles = 102 checks, 0 unexpected: accepted 十六日／じゅうろくにち／16日／１６日／16日間, あと／ちょうど, です／ですね／だよ, あります／しかない／しかありません／もありますよ, 二週間と二日, 二週間ちょっと, 2週間ちょっと, 二週間, fillers; branch 十五日／十七日／15日／あと17日／十五日間; rejected 十四日, 十九日, 三日, 十六, 十六日目, 十八日, 二十日, 一か月, 三週間, 一週間, わかりません.

## Claude review (2026-12-27)

Read in full; the day count (3 → 19 June = 十六日) and the plan (twelve chapters, done Mon 14 June) are right; g-tara-ii-desuka and g-you-ni-mokuteki natural; 「十分間に合います」 reads じゅうぶん まにあいます (checked in the export). No changes. Set `review: ai-checked`.
