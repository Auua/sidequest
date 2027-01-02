# Review: day164-bug

prompt: content/REVIEWING.md · input: review/day164-bug.md

No Gemini in Build 24: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles, office 昼 (ruling 4; C T). 藤井さん, testing the same-day cancellation screen at different times, gets 二時間 for an 朝八時 cancellation of an 十一時 slot; the log dates it the 11th; 高橋さん: the server clock runs on 世界標準時, nine hours behind Japan time, so 0:00–8:59 counts as the day before. Fix: "today" in 日本時間, date code in one function; 藤井さん adds boundary tests (夜中の十二時すぎ, 八時五十九分, 九時ちょうど). Matches the spec (先着順, 二時間 / 当日三十分). 27 nodes, 22 teach words, no variants (the player's plain lines to 藤井さん have no first person).
- Targets (every profile, no variants): g-sei-de: takahashi_yes (九時間の時差のせいで), fujii_aha (サーバーの時計のせいで). g-ta-bakari: f_explain (この画面、昨日できたばかりなので). Both are also taught in day164-river-cleanup; g-te-wa-ikenai-kara is there only (no natural fit here).
- Etiquette: c_fix option 3 (サーバーの設定の問題ですね…日本時間に変えてもらえませんか: putting it on 高橋さん's server) → slip_reply (UTC is the norm; other systems use the clock; the code converts) → c_fix_again. Distinct from day 144's brush-off slip.
- Typed: wait_q (三十分 plain or polite, with 当日だから／同じ日だから／二時間じゃなくて, はず／になる／だった／に決まった; 二時間, 一時間, 十分, 二十分, 三時間, 半時間 rejected; vague 三十分くらい left out, as day 161). gap_q (九時 with まで／前まで／になるまで, 朝・午前・日本時間で, だと思います; 八時五十九分まで accepted as right; 八時, 十時, 十一時, 十二時, 九時間, 九時から rejected). Probe with the real JMdict: 95 answers (wait_q 42, gap_q 41, plus 12 per node wrong), 0 unexpected after adding 朝九時 and だと思う.
- New canon chosen: the server clock is UTC (高橋さん: the same happened in 大阪); found Wed 12 May 一時半, fixed in about twenty minutes, all tests passing at 三時; 藤井さん asks to put the bug on Thursday's slides (day 165 uses it: the third bug found by testing).
- Pins: 世界標準時 (authored gloss; not in JMdict), 設定 1386060/2, 進む 1365980/6 (a clock being ahead), 夜中 1536930, 境目, 原因, 日付, 時差. Readings: 日本 にほん, 二十分 にじゅっぷん, times.
- validate warnings kept: 一時半, 二時間, 九時間, 八時五十九分, 世界標準時 (merged), 本当は (hint), 直せる (etiquette note), せる.
- Sources: all authored.

## Claude review (2026-12-25)

Read in full in every profile it compiles for; 高橋さん's Kansai is right; checked against canon (田中先輩 at the 横浜支社 from 1 April, the waiting-list rules from days 158 and 162, 藤井さん's day 163 slides) and news 164–165 (wind-blown rubbish, rain late on the 13th); compatible with day166-izakaya. No changes. Set `review: ai-checked`.
