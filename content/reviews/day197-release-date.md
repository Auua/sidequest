# Review: day197-release-date

prompt: content/REVIEWING.md · input: review/day197-release-date.md

No Gemini in Build 29: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; office 昼 (一時), Mon 14 June (ruling 2; C T). 29 nodes, 22 teach words; no variants (the player is polite to 部長 and has no first person in her lines).
- Story: last week's test sheet (38 tests, all passed, with 藤井さん's 「保存していません」 and full-width-digit tests, canon 192/194); typed date_q (the 25th, from her 手帳 page of day 176); 部長 phones 森課長 in keigo (only his side is heard, so he relays what 森課長 said afterwards); the date is fixed at Fri 25 June. New facts: 井上さん has been opening the screen on the test environment almost every day since last week; reception has a part-timer (週に二日) besides 井上さん, who will use the manual (fits canon 194's "person covering reception"); the player writes a one-page 受付向けの説明書 by Tue 22 June; 松田さん replies at 二時半 and asks whether reception should prepare anything (部長: put that at the end of the manual).
- Slip: c_date option 3 (move go-live forward to next Monday) → slip_reply (井上さん tries it only on Wednesday; the 25th was promised to 森課長) → c_date_again.
- Typed date_q: grids prefix {'', 六月, 来週の金曜日、, 来週の金曜日の} × 二十五日 cores, and {'', 来週の} × 金曜日 cores. Probe with the real dictionary: 42 answers (30 right incl. digits 25日／２５日, kana, 6月25日, fillers, final ね／よ; 12 wrong incl. 二十一日, 二十四日, 今週の金曜日, 来週の月曜日, 二十五日の木曜日, bare はい), 0 misses after adding 二十五日、金曜日です.
- Targets (all-profile nodes, no variants): g-ni-yoru-to buchou_report (藤井さんの報告によると), buchou_relay (森課長によると), buchou_relay2 (森課長の話によれば); g-muke call_2 (受付の方向けに), buchou_relay2 (その方向けに), buchou_manual (受付向けの), matsuda_reply (受付向けの説明書); g-wa-arimasen-ka mail (ご都合の悪い点はありませんか, the plan's line), buchou_read (quoted), matsuda_reply (準備しておくものはありませんか).
- Pins: 通る 1433030/8, 早める 1601080/1, 都合 1444980/1, パート 1100810/2, 助かる 1344380/3, 点 1441390/5; glosses 本番, 入力画面, テスト環境. Readings: 二日 ふつか, 火 か (二十二日（火）), 説明書 (merged), dates, times, 三十八件.
- validate warnings kept: 本番, 入力画面, テスト環境 (glosses), merged dates and counts, 直せる／頼める (potential forms), お送り, 二時半.
- Sources: authored (Tatoeba searched for によると／向けの説明書／ありませんか lines; nothing fits the scene unchanged).

## Claude review (2026-12-27)

Read in full; 部長 plain and warm to the player, keigo to 森課長 on the phone; ご都合の悪い点はありませんか (g-wa-arimasen-ka), 藤井さんの報告によると／森課長によると (g-ni-yoru-to), 受付向けの説明書 (g-muke) natural. No changes. Set `review: ai-checked`.
