# Review: day255-yamanohi

prompt: content/REVIEWING.md · input: review/day255-yamanohi.md

No Gemini in Build 37: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; station slot `away: riverside`, 朝, Wed 11 Aug 山の日 (ruling 4; D). 24 nodes, 30 teach words. No variants (佐藤さん polite-warm with 〜のよ／〜わね; the player polite, no first person in options; narration with 私).
- Facts: the 土手 route from the 東口 (canon 232), 佐藤さん's late husband (226), her 五時半 mornings (249). New canon: the hill across the river is **星見山** (ほしみやま; fictional, not 若葉), famous for 紅葉, a beginners' path, about an hour to the top; she and her husband climbed it every autumn; 佐藤さん walks the 土手 early in summer. 山の日 began in 2016 (十年ちょっと前 in 2027). No autumn promise; nothing about the plants (day 256; the test checks the nodes never mention ゼラニウム／バジル).
- Slip: c_hill option 3 (「でも、佐藤さんには、もう山はきついですよね」) → sato_slip → c_hill_again. Etiquette hedged.
- Targets (every profile, every path, no variants): g-de-yuumei on sato_hoshimi (星見山は、秋の紅葉で有名なのよ) and n_back (紅葉で有名な山も、今はまだ、夏の緑だ); g-muki on sato_path (山道が、初心者向きなの) and sato_family (子ども連れでも登れるから、家族向きね).
- Sources: n_morning tatoeba:126236 (朝の散歩ほど気持ちいいものはない。) and n_koyo tatoeba:148219 (秋になると山全体が紅葉する。) verbatim; the rest authored.
- Typed i_day: 山の日 (accept: grid of 4 prefixes × 10 cores + 6 plain); branch 1 → sato_holiday for 祝日／休み answers (grid 4 × 12). Probe with the real dictionary: 49 answers, 0 mismatches — accepted 山の日(です／ですね／ですよね／でしょ／だよね／だ), やまのひです, 今日は、山の日です, 八月十一日は山の日です, 山の日という祝日です; branch: 祝日(です), しゅくじつです, 休みです, お休みです, 休日です, 国民の祝日です, 祝日じゃないですか; rejected 海の日です, 山の日じゃないです, 川の日, 月曜日／水曜日／日曜日です, わかりません, 知りません, 山です. 水曜日です is rejected on purpose (何の日 asks for the special day; comment on the node).
- Pins/readings: 紅葉 こうよう 1578780 (not もみじ), 主人 1579780/2 "one's husband", 仕切り 1305170/1, 日 1463770/2; 何 なん (何の日, 何の祝日); 山道 やまみち, 子ども連れ こどもづれ, 星見山 ほしみやま merged.
- validate warnings kept: 歩ける, 登れる (potential forms, not taught).

## Claude review (2027-01-01)

Read in full. No changes. 山の日 began in 2016 (十年ちょっと前 in 2027) and its meaning is right; 星見山 is new canon, no earlier named hill. Set `review: ai-checked`.
