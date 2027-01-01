# Review: day256-sato-plants

prompt: content/REVIEWING.md · input: review/day256-sato-plants.md

No Gemini in Build 37: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; home 夕方, Thu 12 Aug (ruling 5; D). 25 nodes, 26 teach words. No variants (佐藤さん polite-warm; 母 casual LINE, あなた as in earlier calls; the player polite, no first person in options).
- Facts: her ゼラニウム and バジル (156), 佐藤さん's すだれ and watering rule (249), GW plant-sitting over the 仕切り (151), the corridor notice (182; the player's washing slip is recalled), the 宅配便 on Thu 12 and `takkyubin_slot` (251–252), 十八時三十分着 on Mon 16 (226). New canon: the pots go to 佐藤さん's balcony in ３０６ for the four days; the player collects them after she is back (no time fixed). Room numbers are kept out of the spoken text (kuromoji reads ３０６ digit by digit).
- Slip: c_carry option 3 (「じゃあ、廊下のドアの前に置いておきますね。」) → sato_slip → c_carry_again. Etiquette hedged (the shared corridor is kept clear as the way out).
- Targets (every profile, every path, no variants): g-wa-mochiron on sato_water (水やりはもちろん、枯れた葉っぱも取っておくわね) and n_shade (ゼラニウムはもちろん、バジルも); g-nai-uchi-ni on sato_basil (花が咲かないうちに、先を摘んでおくといい — pinching basil before it flowers is standard advice) and sato_dark (暗くならないうちに、運んじゃいましょう).
- Flags: reads `takkyubin_slot` (gozen | yugata | unset → mama_plain), never sets it; sato +1 on both c_thanks options.
- Typed i_back: when she is back — any of the day, the date, the evening or about seven (grids 6 × 8, 3 × 7, 1 × 13 + 17 plain). Probe with the real dictionary: 45 answers, 0 mismatches — accepted 月曜日(の夜)です, 月曜の夜です, げつようびのよるです, 16日です, １６日の夜です, 十六日の月曜日の夜です, 来週の月曜日です, 月曜日の夜7時ごろです, 七時ごろです, 夜です, 月曜日の六時半に駅に着きます, はい、月曜日の夜です, 月曜日の夜ですね; rejected 日曜日, 十七日, 火曜日, 十三日, 金曜日, 十五日の夜, 来週です, わかりません.
- Pins/readings: 先 さき 1387210/1 "tip", 摘む つむ 1437060 (摘ん → base 摘む), 張り紙 1427820/2 "notice", 戻る 1535880/2 "return", すだれ 1559100, 仕切り 1305170/1, 間 1215230/2; かわいそう merged; 洗濯物 せんたくもの.
- validate warnings kept: 四日間 (merged), 運べる (potential), させる (causative), LINE.
- Source: all authored.

## Claude review (2027-01-01)

Read in full. No changes. Return 十五時二十分発 → 六時半 fits the 3 h 10 min ride; the 避難通路 rule and the takkyubin_slot LINE agree with canon. Set `review: ai-checked`.
