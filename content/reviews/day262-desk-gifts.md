# Review: day262-desk-gifts

prompt: content/REVIEWING.md · input: review/day262-desk-gifts.md

No Gemini in Build 38: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; office 昼, Wed 18 Aug (ruling 4; D). 23 nodes, 31 teach words. No variants (部長 plain and warm; 中村さん casual to juniors, polite to 部長; 鈴木さん polite; 高橋さん Kansai; the player casual-polite to 鈴木さん, no first person in options).
- Facts: 鈴木さん back Wed 18 (controller rulings; canon 254); the souvenirs per the controller rulings (no brands; 藤井さん's is おまんじゅう, not ずんだ or 笹かまぼこ; 鈴木さん's where-from not named); the company's break 十三日〜十六日 (canon 253); 小林さん and last year's missed 自動返信 (canon 253). New: 部長 in meetings all morning. The player's おせんべい is "half gone" (no claim about who opened it on Tue 17, so it works with whatever day 261 shows). The 藤井さん swap is not shown (it may belong to day 261).
- Slip: c_open option 3 (「お疲れ様です」でいいんじゃない？) → suzuki_slip → c_open_again. Etiquette hedged (mostly an in-house greeting; client mails usually open with いつもお世話になっております).
- Targets (every profile, every path, no variants): g-o-desu on nakamura_call (鈴木さん、部長がお呼びです) and nakamura_tea (部長、お急ぎですか？); g-mashite on suzuki_report (昨日まで、お休みをいただきまして、ありがとうございました) and suzuki_line (お盆休みをいただきまして、ご返信が遅くなりました). New situations vs day76 (shop, 佐藤さん's dinner) and day77 (thank-you cards).
- Typed i_dates: 十六日 (grid 5 × 15); branch 1 the span 十三日から十六日まで (5 × 7) → suzuki_dates_ok; branch 2 the weekday 月曜日まで (5 × 9) → suzuki_monday. Probe with the real dictionary: 96 probes (48 per profile, f-m and m-m), 0 mismatches — accepted 16日までです, １６日までです, じゅうろくにちまでです, 16日, 十六日までだったと思います, 16日の月曜日まで, えっと、十六日までです; branch 1 13日から16日までです, 十三日の金曜日から十六日の月曜日までです; branch 2 月曜までです, 金曜日から月曜日までです; rejected 十七日まで(です), 十八日, 十五日, 十三日まで, 十四日まで, 十六日から, 六日まで, 十六時まで, わかりません. (The first probe found bare 16日 missing and 月曜日までです rejected: added 十六日 to the core and the weekday branch.)
- Pins/readings: お土産 1002500/1, 一杯 1165670/1, 戻る 1535880/2, 休み 1227500/2, 遅い 1421970/2, 迷う 1532710/2, おせんべい → 煎餅 1391560, おかけ 1207610/8; merged お盆明け, お盆休み, 自動返信, 和菓子屋, どら焼き; お呼び／お急ぎ with base.
- validate warning kept: せる (置かせて, not taught).
- Source: all authored.

## Claude review (2027-01-01)

Read in full. No changes. Six people (canon); 部長's rule-3 report; 鈴木さん's one まして in the client mail; 小林さん agrees with canon 253; 高橋さん Kansai. Set `review: ai-checked`.
