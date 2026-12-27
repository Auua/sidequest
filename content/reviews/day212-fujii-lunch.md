# Review: day212-fujii-lunch

prompt: content/REVIEWING.md · input: review/day212-fujii-lunch.md

No Gemini in Build 31: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; office 昼 in the 休憩室 (ruling 3; C). 17 nodes, 21 teach words; no variants (the player speaks plain to 藤井さん without first person or gendered endings; narration without 私).
- Ruling 3 / Review Focus 1: the player keeps 部長's confidence (day 205): n_secret recalls the promise (何にしても, until the 30th); no option mentions 部長 or 本配属 (tested). c_support's three options are all fine and none hints at the result.
- Slip: c_open option 3 (試用期間、明日までだよね。結果、もう聞いた？ with 鈴木さん and 中村さん at the next table) → slip_result (her chopsticks stop; 鈴木さん glances over; 「……まだ、です」) → c_open_again (two apologetic openers).
- 藤井さん: the result tomorrow or the day after (she thinks); yesterday before going home she went over her own tests again; not sleeping well (last night not at all). 鈴木さん brings her one of two bottles of 麦茶 he froze this morning (首に当てると、気持ちいい). She eats her 卵焼き.
- Targets: g-yoku-amari on n_fujii (いつもはよく食べるのに、今日は、あまり箸が進んでいない) and f_sleep (あまり眠れなくて…全然眠れませんでした); g-temo on f_appetite (暑くても) and f_worry (心配しても…考えないようにしても); g-mae-ni on f_before (結果が出る前に…帰る前に) and close (昼休みが終わる前に). The options also use 結果がどうでも／結果が出る前に／心配しても (not taught there, R22).
- Pins: 晴れ間 1376480/1, 進む 1365980/7 (箸が進む: appetite), 浮かぶ 1497430/3, 減る 1263120, 当てる 1448860/3, 盛り上がる 1379690/2, 超える 1593070/2. Readings: 一回 いっかい (kuromoji いちかい), 何にしても, 三十日, 三十度.
- validate warnings kept: 三十度 (merged), せる (凍らせた split; the card is 凍る).
- No typed node (plan: C). Sources: all authored.

## Claude review (2026-12-27)

Read in full. One change: n_secret's unclear 「何にしても」、三十日が過ぎるまでは、と約束したのだ → 「何にしても、三十日までは、藤井さんには言わないでほしい」と、部長に言われている (keeps 部長's 何にしても from day 205 as his quoted words). Set `review: ai-checked`.
