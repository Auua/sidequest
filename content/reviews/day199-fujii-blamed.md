# Review: day199-fujii-blamed

prompt: content/REVIEWING.md · input: review/day199-fujii-blamed.md

No Gemini in Build 29: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; office 昼 (ruling 4; C T). 28 nodes, 21 teach words; no variants (the player is polite to 井上さん and 高橋さん, plain to 藤井さん and 鈴木さん without a first person, and apologises in polite speech with 私, neutral for either gender).
- Choices for ruling 4: 井上さん (video call at 二時) likes the big letters and the notebook order (she can write while listening on the phone); she asks how to change 人数 after saving (press the customer's line, it opens again; save again). No data is changed in the call. 藤井さん then puts in her 「保存していません」 warning (canon 194); one of twenty-one tests fails (待ちの人数（十九日　十一時）, expected ３人, got ２人). 鈴木さん, short of sleep, blames her change, the last one in. The cause: the player moved テスト花子様 from Sat 19 June 十一時 to Wed 16 June 十一時 in the shared test data on Mon 14 June at 五時十分, so 井上さん would see a booking for "today"; tests only run when code goes in, so Monday showed nothing. This agrees with canon 194 (テスト次郎 made the 十一時 row ３人).
- 高橋さん settles it: demo data and test data kept apart from today; a word to everyone before changing anything shared; 仕組みの問題, not one person's fault.
- Slips: c_react option 3 (joining the blame: 一回、戻してみたら？) → 高橋さん → c_react_again; c_own option 3 (fixing it without a word to 藤井さん) → 高橋さん (その前に、言うことがあるんちゃいますか) → c_own_again.
- Targets (all-profile, no variants): g-ukemi-direct on t_praised (井上さんに、ほめられましたね), n_doubt (藤井さんは、みんなに疑われて), close (私のせいで、みんなに疑われた); g-wake-ga-nai on fujii_soft (待ちの数を、私が壊したわけがありません, said softly) and t_data (このテストが落ちるわけないんですわ); g-a-so-bunmyaku on n_that_time (月曜日の、あの時だ), t_sono (その変更、井上さんに見せるためやったんですね), suzuki_sorry (あの時、ちゃんと見ないで). All new situations vs day47, day123, day112.
- Pins: 落ちる 1548550/8, 伺う 1305700/2 (to ask), 履歴 1549810/2 (log), 迷う 1532710/2 (to hesitate), 共有 1235240/2 (sharing files); 予約一覧／入力画面 glossed. Readings: お二人 おふたり, ３人／２人, 二十一件／二十件／一件, the dates and times, 行 ぎょう (noun only), 一言, テスト花子／テスト次郎.
- validate warnings kept: 入力画面, 予約一覧 (glossed merged words), 六月十六日, 二十一件, 二十件, テスト花子 (merged readings; not taught), 書ける, 直せる, せる, 本当は (inflected forms; not taught).
- Sources: all authored.
- Probe (real JMdict, f-m): who_q 46 inputs: 私です／わたしです／私でした, 私の名前です, 私になってます, 私が変えました／変えたんです／変えてました, 変えたのは私です, 最後に変えたのは私です, 私の変更です／でした, 月曜日の私の変更です, with はい、／実は、／……／すみません、／申し訳ありません、 in front and すみません after, fillers, 自分です, 僕です／僕が変えました, bare 私: all accepted; 藤井さんです, 鈴木さんです, 高橋さんです, わかりません, はい, 月曜日です, テスト花子様です, あなたです, 私じゃありません rejected. 0 unexpected.

## Claude review (2026-12-27)

Read in full; 藤井さん wronged gently, the culprit the player's own Monday test-data change, apology natural; 高橋さん Kansai and settles it as 仕組みの問題; 鈴木さん polite. g-ukemi-direct (ほめられました／疑われた), g-wake-ga-nai, g-a-so-bunmyaku (あの時／その変更) natural. Reworded n_that_time (「今日の井上さんの確認で、予約一覧に『当日』の予約も…」; EN too). Set `review: ai-checked`.
