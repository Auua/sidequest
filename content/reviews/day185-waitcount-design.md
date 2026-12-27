# Review: day185-waitcount-design

prompt: content/REVIEWING.md · input: review/day185-waitcount-design.md

No Gemini in Build 27: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; office 昼 (ruling 4; D C). 18 nodes, 19 teach words, no variants (the player is polite to 高橋さん and plain to 藤井さん with no first person). No typed answers (the plan row is D C).
- Choices made for ruling 4: the design page puts 「待ち　○人」 next to the time (時間の隣), shows nothing for zero (canon 179), and a 「手帳から入力」 button above the list (一覧の上). Colour: one colour only, navy bold, because red is already the colour of the "no reply" notice at the top of 予約一覧 (canon 172); 藤井さん's three samples were black | red from three people | navy bold. 高橋さん adds a caption under the button (「お電話・窓口のお客様」). Sent to 松田さん at 四時半, his reply at 四時五十分 (on time, before 五時). Day 183's kickoff is not quoted.
- Slip: c_color option 4 (どれでもいいよ。藤井さんに任せる) → 藤井さん deflated → c_color_again (the three real picks, each with ごめん、ちゃんと見るね).
- Targets: g-ichi on page (表示の位置は、時間の隣とする／予約一覧の上に…ボタンを置く), takahashi_read (時間の隣やったら／一覧の上ですか。下やのうて), takahashi_note (ボタンの下に、小さい字で). g-dore on fujii_samples (三つのうち、どれがいいと思いますか), c_color text (どれがいいだろう), takahashi_red (どれも、よう見えますわ). New situations vs day7 (shop shelves), day146 (the town), day67 (chocolates).
- Pins: 枠 (authored gloss: a booking time slot; JMdict's "time slot" sense is for broadcasting), 表示 1489610/2, 迷う 1532710/2, 足す 1404700/2. Readings: 行 ぎょう, 一番上 いちばんうえ, 明後日 あさって, 様 さま (after {player}), 予定どおり (merged). validate warnings kept: 予約一覧／枠 (glosses), ○人, 四時半, お送り, せる／生かせる (hints only).
- Sources: all authored (no Tatoeba sentence fits a design review; 8567859 ネクタイどれがいいと思う？ is the wrong scene).
- Probe: none (no input nodes).

## Claude review (2026-12-27)

Read in full; g-ichi (時間の隣／一覧の上／ボタンの下) and g-dore (三つのうち、どれが) natural; 高橋さん's Kansai good; the navy-bold choice and red kept for the no-reply notice agree with canon 162. matsuda_reply 「お約束どおり、ありがとうございます」 → 「お約束どおりお送りいただき、ありがとうございます」 (EN updated). Set `review: ai-checked`.
