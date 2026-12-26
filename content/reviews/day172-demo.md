# Review: day172-demo

prompt: content/REVIEWING.md · input: review/day172-demo.md

No Gemini in Build 25: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles, office 昼 (ruling 5; C T). The waiting-list demo at 青葉システム, 二時: 森課長 and 松田さん (井上さん stays at reception); 部長, 高橋さん, 藤井さん, the player. Test environment with a 一分 wait; three test customers (松田様, 藤井, 高橋) for today's 三時 slot; 藤井さん cancels as a customer; the mail to 松田さん, then to 藤井さん; the red notice on reception's 予約一覧 when nobody answers; the late press; 森課長 answers formally next week after 井上 tries it; the notebook screen at next week's meeting. 30 nodes (with the end), 20 teach words, no variants (the player's only plain line, to 藤井さん, has no first person).
- Canon checked: days 148/158/162 (先着順, one mail at a time; 二時間, 三十分 same day; free slot again plus red text at the top of reception's screen; mail customers only; the showroom's phone number at the bottom of the mail; notebook screen after the demo), day 164 (UTC fixed: the c_test option mentions early-morning cancellations), days 158/166 (testing Mon 17 – Wed 19). The phone number is a placeholder 012-345-6789.
- 松田さん's request (agent C, day169-matsuda-call) is not mentioned, so either outcome fits; if it was added and is shown at the demo, one line after c_yes would do.
- Targets (every profile, no variants): g-to-sureba: mori_sureba (もし三人とも返事がないとしたら), c_explain text (最後の人まで返事がないとすれば). g-tsumari-to-iu-koto: mori_tsumari (つまり、受付の井上は…動けばいい、ということですね), matsuda_tsumari (〜必要は、もうない、ということですね; summing up without つまり, as the note allows). g-ta-ue-de: mori_ue (実際に使ってもらった上で、来週、正式にお返事します), bucho_ue (ご意見を伺った上で…対応いたします). New situations, not day 100's 満開 or day 117's / 119's lines.
- Etiquette (hedged): in front of a client, one's own colleagues without さん and without くださる; slip 藤井さんが…してくださいました → slip_reply (部長 coughs) → c_test_again (藤井が…いたしました). Earlier quests only had it as a note (days 136, 149).
- Typed: count_q (三人／三名／三名様 with 今は／松田様を入れて, 待っています／お待ちです); wait_q (三十分／三十分後 with 当日なので／本番では／今日の枠なので, 待ちます, 次の方／次のお客様に送られます, だけです, になります). Probe with the real JMdict: 58 answers (count_q 26, wait_q 32, incl. 18 wrong ones: 二人, 四人, 二名, 三時, 二時間, 一分, 一時間, 三分, 三十分前, 三十分くらいかかります, はい …), 0 unexpected.
- Pins: 期限 1220560/2, 対応 1409840/3, 本番 1523150/1, 過ぎる 1195970/2, 空き 1609010/2, 環境, 正式; 空き枠 and 予約一覧 authored glosses. Readings: 上 うえ (いちばん上), 二人 ふたり, times and counters. お客様 instead of 方 where kuromoji would read ほう.
- 高橋さん's closing aside in Kansai (ええ, はりました, 早よ, 言うて); with the clients he says nothing.
- Sources: all authored.

## Claude review (2026-12-25)

Read in full in every profile; 高橋さん's Kansai is right; checked against canon (the waiting-list rules of days 158, 162 and 164, 森課長 at the demo, 藤井さん in room 206, the 風鈴, 山口さん at the 市立図書館) and news 171–172; the f-m variant (ハルト's LINE) adds no romance outside f-m. No changes. Set `review: ai-checked`.
