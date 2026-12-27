# Review: day190-input-screen

prompt: content/REVIEWING.md · input: review/day190-input-screen.md

No Gemini in Build 28: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; office 昼 (ruling 2; C T). 23 nodes, 22 teach words; no variants (the player has no first person; plain to 藤井さん and 鈴木さん, polite to 高橋さん).
- Choices for ruling 2: the screen is sketch A (one line: 受けた日／ご希望の日時／お名前／電話番号／人数, B's big letters, canon 179/185); 藤井さん wrote twelve tests before lunch; nine green, three red: (1) 電話番号 「090-1234-5678」 with hyphens → can't save (error); (2) the long test name 「テスト・アレクサンドラ・ウィリアムズ」 cut off at 「…ウィ」; (3) 人数 ０ saves. The fixes are left for day 192 (agent D): 高橋さん rules out smaller letters and asks 藤井さん to work out how to fit long names (the player suggested two lines on one path). Plan: one red at a time (plan_line). The sort fix went live this morning (open; 松田さん's 十時 mail). 鈴木さん skips lunch (chapter five, security; twelve days to Sat 19 June).
- Slip: c_name option 3 (少し切れても、井上さんなら…読めるんじゃない？) → 高橋さん: names must be shown in full → c_name_again (two real fixes, with すみません).
- Targets: g-sugiru on fujii_name (名前が長すぎて、一行に入りきらない) and takahashi_fix (小さすぎたら、せっかくの大きい字の意味がない), also zero_many (多すぎるのも, branch); g-naide on fujii_hyphen (入れないで打つ人), plan_line (いっぺんに直さないで、一つずつ緑に), suzuki_ask (お昼も食べないで、勉強してるの？). New situations vs day14 (clothes too big) and day59 (dentist).
- Pins: ハイフン, 切れる, 九時台 (glosses); 保存 1513940/2 (save), 打つ 1408810/6 (type), 欄 1549350/2 (form field), 途中 1582200/2 (midway). Readings: 一番上 いちばんうえ (kuromoji: いちばんじょう), 問題集 (merged), 人数 にんずう, counts and 二行／一行.
- validate warnings kept: 九時台／ハイフン／切れる (glosses), 十二個／九個／三個／二行／三十度 (merged counts), 090/1234/5678 (the test value), 0/1/100 (digits in hints and accepts), ①②③.
- Sources: all authored.
- Probe (real JMdict, f-m): zero_q 54 inputs. Accepted: ゼロ／ぜろ／0／０／0人／０人／ゼロ人／ぜろにん／零／〇人／0名／０名です, 〜の時(です), 人数が〜, 〜を入れた時, だと思います／じゃないですか／でしょうか, ゼロ以下／0以下, fillers. Branch 1 (minus): マイナス(の時／の数字)／マイナス一人／-1／ゼロとマイナス／ゼロかマイナス. Branch 2 (empty / not a number): 空っぽ／からっぽ／空欄／何も入れない(なかった)時／数字じゃない時／文字. Branch 3: 多すぎる時／百人／100人. Rejected: 一人, 1人, 二人, 大丈夫, わかりません; れいにん misses (rare reading). 0 unexpected.

## Claude review (2026-12-27)

Read in full; the three failing tests set canon for day 192; g-sugiru／g-naide natural; 鈴木さん (the player's junior, polite to her) answered in plain speech → polite (忘れてました／五章目です…). Set `review: ai-checked`.
