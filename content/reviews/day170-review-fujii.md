# Review: day170-review-fujii

prompt: content/REVIEWING.md · input: review/day170-review-fujii.md

No Gemini in Build 25: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles, office 昼 (ruling 3; C T). Tue 18 May, after lunch, day two of full testing. 25 nodes, 17 teach words, no variants (the player's plain lines to 藤井さん have no first person).
- Chosen: 藤井さん's first feature of her own is a demo-data helper for staging, run once on the morning of the demo: (1) today's 十五時 booking, to be cancelled live; (2) three waiting customers on test mail addresses (no real customer can get a mail); (3) a second slot already in the "none of the three replied" state, so reception's red-text notice shows at once (a real same-day wait for three is 九十分, canon day 162). Code and tests good. One point: "today" comes from the server clock, not the shared date function (canon day 164), so run before 九時 it would date every booking the day before. She apologises again and again (三回 before the review starts); 高橋さん: one すみません is plenty. Fixed in twenty minutes with tests before 九時 (夜中の十二時すぎ, 八時五十九分); approved; she asks to run it with the player on Thursday morning. Compatible with agent D's demo (the three test customers; the red text).
- Targets (170 repeats, all-profile, no variants): g-tsumori-wa-nai: fujii_sorry (共通の関数を使ったつもりだったんですけど). g-no-wa-kara-da: takahashi (レビューで見つかるのは、ちゃんと見てもろてるからですわ). g-te-shouganai: fujii_nervous (デモのことを考えると、緊張してしょうがなくて). The plan's 責めるつもりはないよ would be the player's own line (an option, which cannot teach), so 藤井さん's たつもり carries it.
- Etiquette: c_tell option 3 (ここは、こっちで直しておくね。そのほうが早いから) → slip_reply (藤井さん deflated: どこが、だめだったんでしょうか) → c_tell_again (hand the fix back, or ask the leading question). Distinct from day 144 (brushing off a bug) and day 163 (redo it all).
- Typed: wait_q (九十分 / 一時間半, alone or with です／だね／かかる／かかります／くらい／かな, 全部で, and reasons 三十分が三人だから、 etc.; 1時間半 listed with digits because digit + 半 is not derived). Probe with the real JMdict: 40 answers (30 right, 10 wrong: 三十分, 二時間, 六時間, 一時間, 四十五分, 九時, 一時半…), 0 unexpected after adding 1時間半 and くらい／ぐらい／かな.
- Pins: 機能 1221130, 状態 1356730, 承認 1349520, 共通 1234700/1, 修正 1332130, 関数 1590880/2 (programming), 続き 1894690/1, 動かす 1451170/4 (run a program), 通る 1433030/8 (a review passes). Readings: 一回 いっかい, 一人 ひとり, 共通, times. 八時五十九分 is kept only where its merged reading holds (fujii_fix); the fix line says 朝の九時前のテスト.
- validate warnings kept: ステージング, 二日目, お忙しい, 本当は, 待てる, せる (split forms), merged times (九十分, 一時間半, 八時五十九分, 二十分).
- Sources: all authored.

## Claude review (2026-12-25)

Read in full; consistent with day164-bug (one date helper) and day172-demo. One change: `fujii_why` now says the demo uses a one-minute wait (as in day172-demo) and the pre-made "no reply" slot is a backup. Set `review: ai-checked`.
