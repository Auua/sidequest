# AI cross-check: day20-market

prompt: content/REVIEWING.md · input: review/day20-market.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

## Gemini run 2026-12-22: not run

`npm run ai-review day20-market` was blocked by the monthly spending guard (~$1.95 of $2.00 used, next request estimated up to $0.071). No request was made; limits were not raised. Re-run in January, then set `review: ai-checked`.

## Decisions

Decided by the implementer (Claude).

### Author self-check, 2026-12-22 (Claude, Opus)
- 読み lines read in the export (both profile sections): 四時半 よじはん (merged), 五時 ごじ, 中央公園 ちゅうおうこうえん, 広場 ひろば, 屋台 やたい, 手作り てづくり, 飾り かざり, 空 そら (the sky, stalls), 鈴 すず, 黒板 こくばん, 600円／500円 (digits, as on the board; 円 えん), マグカップ代 まぐかっぷだい, 千百円 せんひゃくえん, 両手 りょうて, 一口 ひとくち, 毎年 まいとし, 振り向い ふりむい, 周り まわり, 数 かず, 五、四、三、二、一 ご よん さん に いち, 明かり あかり, 空っぽ からっぽ, 返却口 へんきゃくぐち, お返し おかえし, 振り返る ふりかえる.
- Popup senses (export `(teach)` rows), pinned: 一口 1162370 s2 "sip", 周り 1604290 s3 "people surrounding oneself", つく 1441400 s2 (点く "to be turned on (of a light)"), 明かり 1586210 s2 "lights; lamp", 返却口 2648270 s2 "tray return station", 合わせる 1284480 s2 "to add up; to total" (the lookup gave "to match"), 屋台 1182720 and 両手 1553660 (entry only). 空 in the mug line read そら, so the line uses 空っぽ (からっぽ) instead. The rest show the right first sense.
- Continuity with docs/canon.md, day20-gift and news day 20: same Saturday; gift at 昼 on 駅前の商店街, this scene at 四時半 with the gift bag in hand (gloves, not named, so every profile fits). The market facts follow the news: 中央公園, about thirty stalls (handmade decorations, hot drinks, sausages), the tree lit at 五時; open 11–20時 (she leaves around half past five). Cold wind at noon → it is getting colder at dusk. ハルト does not appear (day19-after review); f-m only adds a closing thought (今度は、ハルトとも来たいな). 鈴木さん is not mentioned. 山口さん (downstairs, polite です／ます, the same アパート グリーンハイツ) is the walk-on neighbour.
- Grammar: N＋がする (new note g-ga-suru, vault "Nがする (aistimus, haju, aani, maku)") at stalls (匂い), bells (音), taste_plain (味), voice (声), countdown (声), bigger (気がします), and her typed シナモンの味がします. …たら、…た (new note g-tara-ta, vault "～たら、～た (odottamaton löytö)") at arrive (行ってみたら、すごい人だった), voice (振り向いたら、山口さんだった), how_plain, yama_story (五時ぎりぎりに来たら…見えませんでした), and her typed 来てみたら、すごい人でした. Both vault ids pass validate with VAULT_DIR. Note examples are Tatoeba verbatim (223713, 212444, 12593036, 3169400; 175989, 184927, 226478, 193092). Review: 〜と書いてある (g-to-kaite-aru) at menu.
- Branches (R15): order — both drinks on the board are orderable (chocolate → served_choc, wine branch → served_wine with its own price). taste — a plain おいしいです／温まります／シナモンが効いています is correct Japanese and branches to taste_plain, where the stallholder models シナモンの味がするでしょう？ how — a plain reply (すごい人ですね, 楽しいです, 初めて来ました) branches to how_plain, where 山口さん models 来てみたら、すごい人でびっくりしました. arrive establishes it is her first visit, so いいえ／毎年来ています are ruled out by the scene and stay misses. Bare はい is in no list (tested).
- Typed answers probed with the real JMdict (97 probes, f-m and m-f, /tmp/sidequest-day20-market, not committed): 97/97 as intended after fixes. Added from misses: 一杯お願いします, シナモンの風味がします, シナモンが効いています (plain branch), うまいです／おいしかったです (plain branch), 来てみたら、人が多かったです／すごく人が多かったです／びっくりするほど人が多かったです／人でいっぱいでした, plain-past 来てみたら、すごい人だった (a little casual to a neighbour, not wrong).
- Etiquette: leaving the used mug on a bench; hedged (多くのマーケットでは), names the social point (someone else clears up) and the practical one (the deposit). The slip option's en is a plain translation. mug_again offers only the two remaining options.
- Length: 27 nodes (≤30); 23 teach words in the quest, about 20 on any one path (温める on the wine path, 返却口 after the slip, 集める on the keep path).
