# Review: day192-tests-pass

prompt: content/REVIEWING.md · input: review/day192-tests-pass.md

No Gemini in Build 28: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; office 昼 (ruling 4; C T). 22 nodes, 22 teach words; no variants (the player's plain lines to 藤井さん have no first person).
- Choices for ruling 4: Monday's three failing tests (day 190, agent C) are kept general here (一つ目／二つ目／三つ目, 「三つのテスト」); the controller reconciles with C's canon. The player fixed the screen Mon–Tue, last change this morning; at 十二時五十分 the first and third pass, the second still fails (typed). The unexpected cause: the second test's value ends in a full-width space (藤井さん typed it with Japanese input on); the screen trimmed only half-width spaces; 高橋さん: 井上さん types with Japanese input too, so the test was right to fail. One added line; all green at 一時半. 藤井さん adds a test with a full-width space on purpose.
- Slip: c_why option 3 (藤井さんのテストが、間違ってるんじゃない？) → 高橋さん: look at both before blaming the test → c_why_again (two apologies).
- Target g-gimonshi-ka on fujii_why (どうして失敗しているか、全然わからなくて), n_half (どうして二つ目だけ落ちたか、これで説明がつく), fujii_finally (どうして失敗したか、やっとわかりました), takahashi_memo (どこを直したか、メモに書いといてくださいね). New vs day60 (母's present). day192-fujii-key repeats it (どこに置いたか).
- Pins: 全角／半角／日本語入力 (glosses, merged), 落ちる 1548550/8, 回す 1199350/5, 値 1581630/3 (reading あたい), 空白 1245950/3, 打つ 1408810/6, 通る 1433030/8. Readings: 一つ目／二つ目／三つ目, 一時半, 十二時五十分, 六月九日, 一行.
- validate warnings kept: 六月九日, 一時半 (merged; not taught), 全角, 半角, 日本語入力 (glossed).
- Sources: all authored.
- Probe (real JMdict, f-m): which_q 45 inputs: 二つ目／ふたつめ／2つ目／２つ目／二つめ／二番目／2番目, with です／のテスト(です)／だけ(です)／のです, まだ／残りは／一つだけ、／落ちてるのは prefixes, が落ちています／が失敗しています(してます)／がまだ失敗しています／が通りません／が通ってません／が赤いです／がだめです, 一つ目と三つ目は大丈夫で、二つ目です, fillers and final ね／だよ: all accepted; 一つ目, 三つ目, 全部, 二つ, 一番目, 三番目のテスト, わかりません, はい rejected. 0 unexpected after adding 二つめ and 二つ目がまだ…
