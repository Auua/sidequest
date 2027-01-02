# AI cross-check: day19-after

prompt: content/REVIEWING.md · input: review/day19-after.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

## Gemini run 2026-12-22: not run

`npm run ai-review day19-after` was blocked by the monthly spending guard (~$1.95 of $2.00 used, next request estimated up to $0.062). No request was made; limits were not raised. Re-run in January, then set `review: ai-checked`.

## Decisions

Decided by the implementer (Claude).

### Author self-check, 2026-12-22 (Claude, Opus)
- 読み lines read in the export: 十一時半 じゅういちじはん, 十時 じゅうじ, 八時 はちじ, 九時 くじ, 一回 いっかい, 噛ま／噛ん (base 噛む), 人前 ひとまえ, 二日酔い ふつかよい, 二次会, 忘年会, 暖房 だんぼう, 冷え (base 冷える), 温まっ (base 温まる), 気になる (merged, one JMdict expression), 行っ いっ (base 行く: 行ったの？ was read おこなった, pinned), 一言 ひとこと (was いちげん in the etiquette note, pinned), LINE らいん, 笑 わら.
- Popup senses (export `(teach)` rows): 噛む "to fumble one's words" (1209240 s3, as in day19-bonenkai), 楽しみ "looking forward to" (1207250 s2: 楽しみにしとく), 気になる "to be curious (about)" (1221690 s2: 気になるなあ), 無事 "safely, without incident" (1530030 s2: 無事に帰れて), スタンプ "sticker" (1070030 s2). The rest show the right first sense (冷える, 暖房, 脱ぐ, 返事, 時期, 緊張, 人前, 絶対, 自慢, 二日酔い, 二次会, 予定, 秘密, 相談, 温まる).
- Continuity with docs/canon.md and day19-bonenkai: the party ended at 21時; nijikai false → home a little before 10 (the platform was packed, as in close_home), true → 11:30 after the karaoke by the station. She gave the toast without tripping (一回も噛まなかった is the canon fact; 噛んだ is in no list). Her drinking: two beers, then ウーロン茶, perhaps a little 熱燗 first — all accepted in drinks. ハルト had not been told about the toast on screen (no partner scene since day 14), so he hears about it here. Saturday (day 20) she shops for his present at 駅前の商店街 (day20-gift, away station-shops): both options keep it a secret. He suggests a call on Sunday night (day 21, day21-haruto-call) at about 9時 to talk over Christmas.
- Grammar: 普通形でしょう？ (new note g-deshou-q, vault "普通形でしょう？ (varmistus)", linked: vault-suggest lists it as linked). Typed target stumble (一回も噛まなかったよ。すごいでしょ？); her option もうすぐクリスマスでしょ？; ハルト models it with male casual だろ？ (緊張するだろ？, 混んでただろ？, プレゼントだろ？) and quotes 「すごいでしょ？」 on the plain branch. The note separates it from falling でしょう (g-deshou) and says ですよね？ suits superiors. Tatoeba examples 11041828, 10450147, 8748146 (verbatim). Review of あまり (day19-bonenkai) is the hinted answer in drinks; typed answers carry no card.
- Branches (R15): stumble — good news without でしょ (一回も噛まなかった, ちゃんと言えた…) is correct Japanese and branches to haruto_plain, which models the target, then rejoins. drinks — 大丈夫／飲みすぎていない answer the question directly and go on with the あまり answers (one direction only, no branch needed). A bare うん is in no list at any input (tested).
- Typed answers probed with the real JMdict (76 probes, /tmp/sidequest-day19-after, not committed): all as intended after fixes. Misses found and fixed: 全然噛まなかった。すごいでしょ, 一回も噛まなかったんだよ。すごいでしょ (prefixes added), 大丈夫だよ (final よ after 大丈夫 is not stripped: listed), ビールを二杯だけだよ, あまり飲んでいません, あまり飲んでないし、大丈夫, ちょっとだけ飲んだ, ありがと、おやすみ.
- Etiquette: replying hours late on LINE without 遅くなってごめん／今気づいた; hedged (多いです, ことがあります, 気にしないカップルもいます); the slip option's en is a plain translation. reply_again offers only the two good replies.
- Profiles: f-m only (romance; ruling: its grammar stays f-m-only). English hints avoid the player's gender.
- Length: 25 nodes (≤30); 20 teach words in the quest, 19 on any path (絶対 on the main path, 自慢 on the plain branch).
- validate warnings kept (justified in the YAML header): ハルト and LINE (names), 十一時半 (merged for its reading), せる (待たせて, causative).

### Language review (Claude Opus), fix round 1, 2026-12-22 (task-15-review.md)
- Important 1: applied. The stumble target's prefixes are now the plain branch's sentences (28, incl. 噛まずに言えた, 噛んでいない, 〜の, 完璧, 言えた, 大丈夫だった) after the reason openers (緊張したけど、, 練習したから、, 昨日練習したから、, ゆっくり話したから／言ったから、), each with or without よ; the brag-first order (すごいでしょ。一回も噛まなかった) goes on too; すごいよね／すごくない after the news goes to the plain branch. drinks gains お酒はあまり飲んでいない, 二杯だけ飲んだ family, 二杯しか飲まなかった, あまり強くないから、あまり飲まなかった, 熱燗を少し飲んだけど／飲んで、…ウーロン茶にした, 大丈夫だよ、ウーロン茶にしたから, 二日酔いにはならない. goodnight gains ハルトもお疲れ様, うん、お風呂に入ってから寝るね, お風呂で温まってから寝るね, ハルトも温かくして寝てね, また日曜日ね, 電話、待っているね.
- Implementer concern 1: the hand-listed bare 大丈夫だよ entries are removed (engine fix fe1c66b; probed).
- Important 2: applied. reply_again says ずいぶん長く待たせてしまった; reply_choice's hint says もう長い時間がたっています.
- Important 3: applied. haruto_plain opens ちゃんと言えたんだ！ やるじゃん！, which fits every plain answer.
- Minors: 後輩の鈴木さん; ハルト thought she was busy (忙しいのかと思った), not asleep; drinks hint ビールを二杯飲んで、そのあとはウーロン茶; ビールを二杯だけだ dropped; おやすみー dropped (the engine matches it); はーい、 kept with a comment (the engine doesn't match はーい from はい: probe); bare 上手でしょ dropped (doesn't answer 噛まなかった？; tested as a miss), bare すごいでしょ／えらいでしょ／頑張ったでしょ kept as an implied yes (YAML comment); g-deshou-q hedges だろ？ as 男性に多い. Karaoke timing noted, no change.
- Probes: the reviewer's 116 (/tmp/day19-after-review) pass 116/116; my own 80/80 (real JMdict).
