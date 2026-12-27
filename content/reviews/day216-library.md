# Review: day216-library

prompt: content/REVIEWING.md · input: review/day216-library.md

No Gemini in Build 31: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; station away slot `library` (new place), 昼, Sat 3 July (ruling 7; C T). 28 nodes, 40 teach words. Facts as news 216 and the controller notes: the 「読み聞かせの会」 in the 子ども室 from 十時, ages about 4–7, about ten children; the player arrives at 九時半 (day 211, agent C); 山口さん runs the 子ども室 herself; the book 『ねこのポストやさん』 (red postbox on the cover) is given back at the end. The 会 ends at 十一時半 (the course hours); the reading itself is short.
- The story is written here (the ruling gives only the premise): a white cat runs a little post office deep in the forest and delivers letters every morning on a red bicycle; an old dog at the edge of the forest has never had a letter; the cat asks all the animals to write to him; next morning the basket is full and he wags his tail. The cat has no name, in case day 211 named it differently.
- Bring-back targets (every profile):
  - **g-futsuukei**: boy_who (お姉さん／お兄さん、だれ？ 図書館の人？ — base and male variant both teach it), girl_q (the plan's line: その犬、どうなるの？), girl_yokatta (よかった！ 犬、うれしかったね).
  - **g-he-de-to**: boy_bike (the plan's line: 図書館へ、お母さんと、自転車で来たよ), girl_bus (おばあちゃんと、バスで来た).
  - **g-ga-suki**: boy_suki (恐竜の本が好き), girl_suki (ねこが好き), yamaguchi_jouzu (読むのが、お上手ですね — 上手 praising someone else, per the note). The player's どんな本が好き？ is in the options (c_ask).
- Slip: c_photo option 3 (posing the children for a souvenir photo) → yamaguchi_slip (photos of children only after asking the families; none during the 会) → c_photo_again. yamaguchi +1 on every fine option.
- Typed q_how (a boy: how does the cat deliver the letters? — page1 shows 赤い自転車で): grid prefix {'', 赤い, 毎朝赤い, 毎朝} × {自転車で, 自転車, 自転車に乗って(いく／届ける…), 自転車で届ける(の／んだよ), 自転車で行く(の／んだ)…} (64 answers). Probe (real dictionary): 36 answers, 0 mismatches (じてんしゃで, あかいじてんしゃで, 自転車だよ, えっと、自転車で accepted; 歩いて, 車で, バスで, 青い自転車で, 手で, ポストで, 飛んで, はい rejected).
- Pins: 読み聞かせ, 子ども室, ポストやさん (glosses), はずれ 1203300/1, 恐竜 1591710, 抱える 1516310/1, はり紙 1427820/2, 走り出す 1402480/2, だれ 1416830 (was the sauce), ちゃんと 1007720/2, 今度 1289370/2; 一人 ひとり, 一回 いっかい.
- Sources: authored.

## Claude review (2026-12-27)

Read in full. No changes. Agrees with the day 211 and 216 news facts; the children's plain speech carries g-futsuukei naturally; the photo slip is a good real-world rule. Set `review: ai-checked`.
