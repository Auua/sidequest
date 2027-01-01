# Review: day253-out-of-office

prompt: content/REVIEWING.md · input: review/day253-out-of-office.md

No Gemini in Build 37: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; office 昼, Mon 9 Aug (ruling 2; D). 23 nodes, 25 teach words. No variants (部長 plain and warm; 鈴木さん and 藤井さん polite; the player polite at work, no first person in options; narration with 私).
- Facts: company closed 13–16 Aug, the player works Thu 12 and is back Tue 17, 鈴木さん also off Tue 17, 藤井さん off Thu 12 (canon 229, controller ruling); 部長's "don't read mail over the holiday" (229) is what 藤井さん recalls in the slip; the GW reply of day 150 (dates and when you reply, no private reason) is the model. New canon: 部長 checks everyone's 自動返信 this year; 鈴木さん forgot his last お盆 and 取引先の小林さん kept phoning. 大川商事's pending answer is only hinted at (大事なお客様のお返事を待っている時期).
- The mail is a `style: document` node in written style (弊社, 夏季休業とさせていただきます, 期間中, 順にご返信いたします); doc_a | doc_b differ only in the closing line chosen at c_close (not tracked).
- Slip: c_close option 3 (「なお、休みの間も、メールは時々確認いたします。」) → fujii_slip → c_close_again (the two ordinary endings). Etiquette hedged.
- Targets (every profile, every path, no variants): g-te-kara-de-nai-to on bucho_rule (私に見せてからでないと、設定はしないこと) and n_print (部長に見てもらってからでないと、設定できない); g-ba-yokatta on suzuki_confess (あの時、ちゃんと設定しておけばよかったです) and bucho_last_year (去年から、こうすればよかったな). New situations vs day107/day200 and day46.
- Typed i_suzuki: 鈴木さん's return day, 十八日 (or 水曜日). Grid of 3 prefixes × 28 cores plus 6 plain answers. Probe with the real dictionary (scratch script, not committed): 46 answers, 0 mismatches — accepted 十八日／18日／１８日／じゅうはちにち, 十八日以降です, 十八日の水曜日です, 水曜日です, 十八日にしてください, 十八日でいいと思います, 十八日だよ, 十八日（水）以降です, with じゃあ／それなら／えっと; rejected 十七日(です), 十六日, 十九日, 火曜日, 木曜日, 十八時, 八日, はい.
- Pins/readings: 順に 1342240, 危うく あやうく (base 危うく) 1218370/2 "nearly", しっかり 1594400/3 "properly", 何度も 1189200 (merged), 設定 1386060/2, 間 あいだ 1215230/2; 夏季 かき, 取引先, 一人一人 merged; （月） げつ and （火） か in the mail. 件名 reads けんめい.
- validate warnings kept: 五通, 八月十三日, 青葉システム (merged readings, not taught); 本当は, おかけ, せる (hints and keigo forms, not taught).
- Source: all authored (no Tatoeba sentence fits an office out-of-office reply).

## Claude review (2027-01-01)

Read in full. Fixed the node count in the author notes (23, not 24). 藤井さん's quote of 部長's rule matches canon 229 and the day-254 whiteboard; 鈴木さん's 18th agrees with day 254. Set `review: ai-checked`.
