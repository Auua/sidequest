# Review: day23-sento

No Gemini in Build 4 (Anna, 2026-12-23): the controller's language review goes below the author notes.

## Author notes (agent C, Claude Opus, 2026-12-23)
- Sources: all lines `source: authored`. 銭湯 details from general knowledge of Tokyo-area neighbourhood baths: shoe lockers with wooden key tags (下足札), 女湯 red／男湯 blue のれん, a 番台 attendant, かけ湯 and washing before the bath, no towels in the 湯船, tie long hair up, dry off before the changing room, rinse the stool and 桶, Mt Fuji mural, a hot and a lukewarm bath, コーヒー牛乳／フルーツ牛乳 after. Prices are my call (brief): 大人 五百五十円 (Tokyo's 2025 fixed price is 550円), 貸しタオル 一枚 二百円, milk 百六十円. Grammar-note examples from Tatoeba (10016624, 80357, 660874, 171182, 143724, 147421, 149679) plus one authored line each.
- Scene: Tue 22 Dec (冬至) 八時, after day23-yuzu (佐藤さん: towels at the 番台, soap inside, go before 九時). All profiles; variants by player gender on noren (女湯／男湯, 私／僕), undress (tie long hair / short hair) and the regular in the bath (常連のおばあさん, 〜わよ／常連のおじいさん, 〜かい, 〜よ).
- Grammar: g-wo-kudasai (new, vault "Nをください (pyynto saada jotain)"): typed タオルを一枚ください and コーヒー牛乳を一本ください, modelled in towel_count／towel_ok. g-tara (new, vault "～たら (jos, kun)"): 髪が長かったら, 上がったら, 使ったら, 熱かったら; typed 使ったら、どこに返せばいいですか. g-nara (new, vault "～なら (jos kerran)"): お湯に入るなら、先に体を洗ってください (the brief's line), タオルなら, お湯に入るなら、どうするんだっけ. Review g-naide-kudasai, g-to-shizen, g-counters, g-te-aru, g-toori-ni, g-mada-koutei.
- Branches (R15): ask_towel — no count or 二枚 → towel_count (番台: 一枚あれば十分ですよ。一枚でいいですか？) → towel_ok (she asks again with 一枚) → rejoin. ask_return — no たら clause → return_plain (番台 answers with 使ったら). ask_milk — フルーツ牛乳 → milk_fruit (flag sento_milk = fruit).
- Etiquette: enter option 2 (寒いから、すぐ湯船に入る) → enter_again with the two others.
- Flags set: sento_milk = coffee | fruit, sento_visited = true.
- Pins: 札 1298970 s2 (ふだ), のれん s1, 脱衣所 s2, 洗い場 s2, 湯船 s1, かけ湯 2738790, 上がる s4 "to get out (of water)", まとめる gloss "to tie up (hair)", 女湯 1345390, 男湯 2573900, 貸しタオル gloss, おつり 1270550, 先に 1387280 s2, 渡す s3, 合わせる s2, 横 s4, 流す s3, ひく 1169250 s6.
- Probes (real JMdict, f-m and m-f, /tmp/sidequest-day23-sento): 127/127 as intended after one fix (added タオルを忘れたので／持っていないので、貸して（もらえますか／ください） to the no-count branch). Intended misses: はい, bare タオル／一枚／コーヒー牛乳 (fragments), タオルを一枚 (no verb), タオルを三枚, 石けんをください, 牛乳をください (which one?), コーヒーをください, ビール, タオルを返します.
- 30 nodes (the limit); 31 teach words (trimmed from 50: everyday words such as 鍵, 椅子, 熱い, 笑う, 返す and the money words are left untaught; the popup pins stay).

## Controller language review (Claude, 2026-12-23; no Gemini)

Read every line, option, accept grid, variant and hint; checked flags and canon.

**Decisions:** none needed. Prices add up (550＋200＝750, change 250; milk 160); rules use ～なら／～たら naturally; the 女湯／男湯 and regular (おばあさん／おじいさん) variants are right; Nを［数］ください with a count retry. 30 nodes, teach count 31: accepted (the bath is a new place with its own vocabulary).
