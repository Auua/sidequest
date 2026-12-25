# Review: day138-new-senior-drink

prompt: content/REVIEWING.md · input: review/day138-new-senior-drink.md

No Gemini in Build 20: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles, station away `izakaya` 夜 (ruling 6; C). Fri 16 Apr, 八時〜十時 at まるや, right after day138-shinkansen-booking (she left home at 七時半). 高橋さん, 鈴木さん and 藤井さん were already at a table at the back. 24 nodes (25 with the end), 20 teach words.
- Targets on all-profile lines: **g-nazenara** (t_rule, 高橋さん quoting the first senior he worked under in 大阪: 「必ずテストを書け。なぜなら、未来の自分は他人だからだ」, the plan's wording; a quoted rule keeps the written register natural inside his Kansai speech); **g-tatte** twice (t_tatte, 高橋さん: コードにいくら説明を書いたって、半年たったら、だれもちゃんと読まへん; s_regret, 鈴木さん: 今さら後悔したって、遅いんですけど). f-m also hears いくら準備したって (t_gw2 variant), an extra only.
- New grammar notes: g-nazenara, g-tatte (vault ids from the brief; validate with VAULT_DIR passes). Note examples from Tatoeba verbatim (156329, 158608; 11735140, 12508576).
- 高橋さん's reasons (new canon): his wife's family is here and her parents are getting older (近くにおったほうが安心), and he wanted to work somewhere new from scratch (一から). GW: he stays home (his wife's family is here). He paid tonight (先輩らしいこと、まだ何もしてへん). Kansai: ほな, ほんま, やから, おった, 言うてはった, 読まへん, 行かはる, してへん, ええなあ, わ.
- 藤井さん leaves at 九時 for tomorrow morning's 中央公園 flea market (news 139; her flat is still bare): sets up day139-flea-market. She asked to write down the rule (メモしてもいいですか).
- Etiquette: leave option 3 (えー、まだ九時ですよ。もう一杯だけ) → leave_again (the two send-offs). Accepting 高橋さん's treat: both options fine.
- Typed order (any drink, the day61 drink × ending grid plus 同じもので) and gw_in (going home politely: 実家に帰ります／帰省します／実家です, with dates or 新幹線で). Probe with the real dictionary: 69 answers (incl. 22 wrong: はい, いいえ, ビールを飲みます, 水をください, コーヒーをお願いします, どこも行きません, 旅行します, 実家に帰りました, plain 実家に帰る／帰省する to a senior…), 0 mismatches after adding 生一つ／とりあえず生. Kept out: plain forms to 高橋さん (hint asks polite), 彼と実家に帰ります (f-m nuance; the gw_tell variant tells it instead).
- Pins: ほんま 2001000 (本真), 一杯 1165670/2 (one drink), 生 1378450/7 noun (draught beer), 失礼 1320230/3 (to leave), 他人 1581400/3 (stranger). Readings: 一から, フリーマーケット (merged), 言うて (base 言う), 日本酒 にほんしゅ.
- Validate warnings kept: せる (聞かせ／出させ causative stems), names.
- Male players: the player is polite to all three, so no 僕 variants needed.

## Claude review (2026-12-25)

- `t_gw2` (base): day137-tea has 高橋さん going to 大阪 with his wife for GW → 「僕は、妻と大阪の実家に帰ります。切符、取るのに三十分も待ちましたわ。」; canon line updated.
Set `review: ai-checked`.
