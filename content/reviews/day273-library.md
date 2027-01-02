# Review: day273-library

prompt: content/REVIEWING.md · input: review/day273-library.md

No Gemini in Build 39: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles, the 市立図書館 昼 (station slot `away: library`; ruling 8; C), Sun 29 Aug, a little after 二時, the last Sunday of the holidays. 28 nodes. No variants anywhere.
- The notice at the door (document): open to 夜八時 until 八月三十一日（火） (news 266), help finding homework books; closed 八月二十五日（水） for the typhoon (controller ruling).
- 山口さん at the counter: **new canon** — not one of her usual days (Mon/Wed/Fri mornings, canon 114); she came in to help on the last Sunday of the holidays. She heard from 佐藤さん that the player went to かもめ浜 last Saturday (canon 265; companions not named, so it fits f-m and the others — in f-m it assumes the player mentioned it to 佐藤さん).
- A boy by the window (小学生, unnamed) with a blank 原稿用紙: his mother told 山口さん he hasn't written one character of his 読書感想文; school on Wednesday (2学期 Wed 1 Sep). He has read the book.
- Slip: c_boy option 3 (えっ、まだ一文字も？ それは、まずいですね！) → y_slip (しーっ。聞こえちゃうわ; he hung his head) → c_boy_again. Note hedged: a surprised remark loud enough to be heard can embarrass; people lower their voice or say nothing.
- The 館長's sheet 【読書感想文の書き方】 (three steps; ※上手に書く必要はありません。自分の言葉で書きましょう — canon 235's 館長 words); 山口さん takes it and a pad of 付箋 to the boy; he reads it, opens his book, sticks on his first 付箋; at the close his first line is written.
- The player's books (`summer_book`, canon 223/235): **new canon** — she finished the bought one last week and today borrows the other two (titles per flag; unset → 残りの二冊). Her library card is assumed (canon 114/185 left it untracked).
- 貸出票 (faint ink): 貸出日 八月二十九日（日）, 返却日 九月十二日（日）, 二冊. Typed (ret_q): the due date, read out because it is upside down from 山口さん's side. Probe in the YAML header: 37/38 right answers match (only 9/12です misses), 16/16 wrong rejected (the loan date, other days).
- **Targets (all-profile, no variants, every path):** g-n-datte on y_sea (かもめ浜に行ったんだって？, rising) and y_boy (一文字も書いてないんだって, falling); g-renyou-chuushi on open (延ばし、), sheet (読み、／考え、／比べ、), n_boy (紙を読み、本を開き、).
- Pins: 開館 1202580/1, 延ばす 1600290/2, 休館 1836050, 館長 1216240, 原稿用紙 1261370, 付箋 1496460, 一文字 2196030/1 (ひともじ), 場面 1355910/1, 比べる 1483540/1, はる 1427900/1, 窓ぎわ 1401430, 日焼け 1602220/1, そろう 1406110/1, うすい 1475480/2, 帰り 1221250; glosses 読書感想文, 感想文, 貸出票, 返却日. Readings: 読み終わっ (base 読み終わる), 一人 ひとり, 一行目 いちぎょうめ, （火）（水）（日） か／すい／にち.
- yamaguchi +1 on c_sea. Reads summer_book; flags none.
- Sources: authored.

## Claude review (2027-01-01)

Read in full. No changes. Library hours and the closed Wed 25 agree with news 266/269; the three summer books follow summer_book (canon 222); due Sun 12 Sep. Set `review: ai-checked`.
