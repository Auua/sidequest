# Review: day194-screen-demo

prompt: content/REVIEWING.md · input: review/day194-screen-demo.md

No Gemini in Build 28: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; office 夕方 四時, Fri 11 June, the last build day (ruling 6; C T). 29 nodes, 21 teach words; no variants (the player is polite to 高橋さん and has no first person).
- Choices: 高橋さん role-plays the person covering reception on 井上さん's day off (the reason for his caption on day 185), so his questions are a newcomer's real questions in standard polite speech (g-ka-question) and he takes in each answer with そうですか before the next (g-sou-desuka); out of role he is Kansai (ほな, あきません, ええやないですか, おる, 見ときましょ). 藤井さん plays a phone customer (テスト次郎, Sat 19 June 十一時, 二名), so the 十一時 count goes 「待ち　２人」 → 「待ち　３人」 on saving.
- Colour mix-up (agent C's day 190–191: 保存 green, 取り消し orange, 松田さん's proposal; 高橋さん already said orange next to red looks alike): with everything typed in, 高橋さん asks about the "red" button — is it for deleting? 藤井さん: 赤じゃありません。オレンジです — on the projector it looks reddish; it is 取り消し, to stop an entry. Second g-ja-arimasen: 高橋さん jokes that テスト一郎様 and テスト花子様 (canon 178) must be siblings; 藤井さん: 本物のお客様じゃありません (and repeats canon 178's 本番のデータは、テストに使ってはいけません). 高橋さん: 井上さん tries it on Wednesday (agent C: Wed 16 June 二時).
- Release date not fixed (ruling 6): after next week's tests; 高橋さん won't decide on a Friday evening (canon 187); the player talks to 部長 on Mon 14 June (day 197). 藤井さん adds a test: closing without saving shows 「保存していません」.
- Slip: c_button option 3 (下に書いてあるとおりです。見ればわかりますよ) → slip_reply (高橋さん out of role) → c_button_again.
- Typed saved_q: not yet saved (the 保存 button still unpressed). Grid prefix {'', いいえ、, いえ、} × cores (まだです, まだ, まだ保存されていません…, 保存ボタンを押してください…, 保存を押すと、保存されます…). Probe with the real dictionary: 51 answers (39 right, incl. 緑のボタンを押してください incl. kana, particle-less 保存ボタン押してください, contractions, fillers; 12 wrong incl. はい、保存されました, はい、まだです, bare いいえ), 0 misses.
- Targets (all-profile nodes, no variants): g-ka-question tq_machi, tq_zero, tq_button, tq_orange, tq_saved, tq_names, fujii_release; g-sou-desuka tq_zero, tq_saved, tq_names, fujii_sou; g-ja-arimasen fujii_orange, fujii_names.
- Pins: 映す 1588330/1, 表示 1489610/2, 保存 1513940/2, しるし 1168060/1, ふり 1361130/3, 空く 1586270/4, 代わり 1590770/2, 迷う 1532710/2, 足す 1404700/2; glosses 予約一覧, 入力画面, 本番 (JMdict's 本番 senses are stage/performance). Readings: 何です なんです (validate warns: merged), 一人 ひとり, 一番下 いちばんした, merged times, counts and test names.
- validate warnings kept: 予約一覧, 入力画面, 本番 (glosses), テスト一郎／テスト花子／テスト次郎, 二名／三名 (merged; not taught).
- Sources: authored (Tatoeba searched for 赤じゃありません／本物じゃありません／もう保存: nothing fits unchanged).

## Claude review (2026-12-27)

Read in full; the colours agree with canon 191 (green 保存, orange 取り消し) and 「赤じゃありません、オレンジです」 (g-ja-arimasen) lands naturally; 高橋さん Kansai. The screen's columns now match canon 190 (受けた日、ご希望の日時、お名前、電話番号、人数; JA and EN). Set `review: ai-checked`.
