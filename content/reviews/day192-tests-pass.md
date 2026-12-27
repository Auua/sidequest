# Review: day192-tests-pass

prompt: content/REVIEWING.md · input: review/day192-tests-pass.md

No Gemini in Build 28: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; office 昼 (ruling 4; C T). 22 nodes, 23 teach words; no variants (the player's plain lines to 藤井さん have no first person).
- Choices for ruling 4, agreeing with canon 190 (agent C, via the controller): Monday's three failures were (1) a phone number with hyphens rejected, (2) the long test name cut off, (3) 人数 ０ saved. Fixes (Mon–Tue, the player): (1) hyphens removed before saving; (2) a wider name box, long names wrap onto two lines (C left this open; no smaller letters, as 高橋さん ruled); (3) 人数 saved only from one up. At 十二時五十分 (2) and (3) pass, (1) still fails (typed). The unexpected cause: the hyphens in 藤井さん's test value are full-width (she typed with Japanese input on); the screen removed only half-width hyphens; 高橋さん: 井上さん types with Japanese input too, so the test was right to fail. One added line; all green at 一時半. 藤井さん adds a full-width-digits phone test on purpose.
- Slip: c_why option 3 (藤井さんのテストが、間違ってるんじゃない？) → 高橋さん: look at both before blaming the test → c_why_again (two apologies).
- Target g-gimonshi-ka on fujii_why (どうして失敗しているか、全然わからなくて), n_half (どうして一つ目だけ落ちたか、これで説明がつく), fujii_finally (どうして失敗したか、やっとわかりました), takahashi_memo (どこを直したか、メモに書いといてくださいね). New vs day60 (母's present). day192-fujii-key repeats it (どこに置いたか).
- Pins: 全角／半角／日本語入力 (glosses, merged), 落ちる 1548550/8, 回す 1199350/5, 値 1581630/3 (reading あたい), 欄 1549350/2, 打つ 1408810/6, 通る 1433030/8. Readings: 一つ目／二つ目／三つ目, 一番目, 一人 ひとり, 人数 にんずう, 〇人, 二行, 一時半, 十二時五十分, 六月九日, 一行.
- validate warnings kept: 六月九日, 一時半, 二行, 〇人 (merged; not taught), 全角, 半角, 日本語入力 (glossed), 090／1234／5678 (the test value's digits).
- Sources: all authored.
- Probe (real JMdict, f-m): which_q 51 inputs: 一つ目／ひとつめ／1つ目／１つ目／一つめ／一番目／1番目, 電話番号／でんわばんごう, with です／のテスト(です)／のです／だけ(です), ハイフンのテスト, 一つ目の電話番号, ハイフンありの電話番号, まだ／残りは／一つだけ、／落ちてるのは, が落ちています(ます)／が失敗しています／がまだ失敗してます／が通りません／が赤いです／がだめです, 名前と人数は大丈夫で、電話番号です, fillers and final ね／だよ: all accepted; 二つ目, 三つ目, 名前, 長い名前, 人数, 全部, 二つ, わかりません, はい, ハイフンです (the cause, not the test) rejected. 0 unexpected.

## Claude review (2026-12-27)

Read in full; agrees with canon 190 (the three tests). The test value now shows full-width hyphens 「090－1234－5678」 so the 'slightly longer' clue is visible. g-gimonshi-ka (どれ／どうして…か) and g-basho-desu natural; 高橋さん Kansai. Set `review: ai-checked`.
