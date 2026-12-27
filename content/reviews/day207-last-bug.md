# Review: day207-last-bug

prompt: content/REVIEWING.md · input: review/day207-last-bug.md

No Gemini in Build 30: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; office 夕方, Thu 24 June, the 予備日 (ruling 5; C T). 28 nodes, 27 teach words; no variants.
- The bug (my choice, new): a race condition in the waiting count. On each cancellation the program read the count and subtracted one; two cancellations in the same second (高橋さん and 鈴木さん at the rehearsal, 一時五十二分十秒) both read 「一人」 and both subtracted: 「待ち　－１人」. 藤井さん's tests cancelled one at a time, so it never reproduced. Not the UTC bug (165) or the text-sort bug (187). Fix: recount the waiting customers every time; "show 0 for a minus" is offered and turned down (it only hides it). Green at 七時四十分; it goes into tomorrow's 七時 switch-over by 高橋さん from the office.
- 高橋さん's line keeps the note's form: 今さら焦っても始まりませんわ (polite + Kansai わ) rather than 始まらへん.
- Slip: c_leave option 3 (お先に, leaving 藤井さん alone) → slip_leave (高橋さん) → c_leave_again. c_fix has no etiquette (option 1 gets a technical correction).
- Targets (all-profile, no variants): g-toki fujii_tired, n_same, t_explain, fujii_why, close (third quest for this shaky point); g-you-ga-nai fujii_yougana (再現しないと、直しようがありません), suzuki_worry (説明のしようがない); g-temo-hajimaranai takahashi_calm, n_think. New vs day11/45, day102, day128.
- Pins: 再現 1292640/2, 瞬間 1341210/1, 引く 1169250/10 (subtract), 記録 1223440/1, 回す 1199350/5, 合う 1284430/2, ちゃんと 1007720/2, いよいよ 1587670/2; glossed 切り替え (switch-over), 数え直す, 本番, 枠, 予備日.
- Sources: all authored.
- Probe (real JMdict, f-m): q_time 53 inputs — 同じです／でした, 同じ時間です, 同時です／でした, 同じ秒です, 秒まで同じです, 二つとも〜, 一時五十二分十秒です and 1時52分10秒(です) (digits listed explicitly: the merged kanji time with seconds did not take digits), kana おなじです／どうじです／いちじごじゅうにふんじゅうびょうです, 違いません, 一秒も違いません, 同時に押しています／押されています, fillers: accepted; 一時五十二分(です)／1時52分です → branch t_sec; 違います, わかりません, 一時半です, 二時です, 高橋さんです, 十秒違います, マイナス一人です, 一人です, 一時五十分です, はい rejected. 0 unexpected.

## Claude review (2026-12-27)

Read in full; the same-second double cancellation is a clear, new bug; the fix (recount, not subtract) and the times (七時四十分 green, 七時 switch-over) agree with day 208. 〜とき (five nodes), 直しようがない／説明のしようがない, 焦っても始まりません natural; 部長 plain-warm. No changes. Set `review: ai-checked`.
