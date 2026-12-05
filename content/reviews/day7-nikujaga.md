# AI cross-check: day7-nikujaga

prompt: content/REVIEWING.md · input: review/day7-nikujaga.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

## Gemini run 2026-12-05 (gemini-3.8-flash)

| # | node | problem | suggested fix |
| --- | --- | --- | --- |
| 1 | itadaki | The reading for 二人で is given as ににんで instead of ふたりで. | てーぶるにむかいあってすわるふたりでてをあわせて |
| 2 | walk | The reading for 二人で is given as ににんで instead of ふたりで. | たべおわってはるとをえきまでおくったえきまえのきにはあおとしろのらいとがたくさんついているきょうのごじからはじまったいるみねーしょんだふたりではなしながらゆっくりあるいた |
| 3 | solo_line | The reading for LINE was mangled into ぃね instead of らいん. | しゃしんをとってはるとにらいんをおくろう |
| 4 | share (2 etiquette) | The reading for お骨 (cremated bones) is given as おほね instead of おこつ. | おはしからおはしへたべものをわたすのははしわたしといっておそうしきでおこつをひろうときのやりかたをおもいださせるのでしょくじのときはしないほうがいいとされていますきにするひとがおおいのでおさらにのせてあげましょう |
| 5 | soy (accept) | The normalized reading for ４５ｍｌ is listed as よんごみりりっとる instead of よんじゅうごみりりっとる. | よんじゅうごみりりっとる |

## Decisions

- 2026-12-05 #1, #2 (itadaki, walk: 二人で read ににんで): applied. Readings pin `二人: ふたり`; the export now reads ふたりで.
- 2026-12-05 #3 (solo_line: LINE read ぃね): applied. Readings pin `LINE: らいん`.
- 2026-12-05 #4 (share etiquette: お骨 read おほね): applied. Readings pin `お骨: おこつ`.
- 2026-12-05 #5 (soy accept: ４５ｍｌ read よんごみりりっとる): applied. Readings pin `４５ｍｌ: よんじゅうごみりりっとる` (as in day1-cooking).
- Self-review (native re-read before the run): ojama now ends 「部屋中いい匂いする。」 and help opens 「お、肉じゃがだ。うまそう。」, so he no longer asks 「肉じゃが？」 and then answers 「うん」 himself. Cards checked in the export: 進む is pinned to sense 7 ("to grow (of appetite)", ご飯が進む) and 送る to sense 2 ("to see off, to escort").
- Opus language review, round 1 (no new Gemini run): gochiso now also accepts her own ごちそうさま(でした) (with うん／ふふ／私も), the よ forms of また作る, いいよ, もちろん, どういたしまして and うれしい／ありがとう, and its note says that the cook says ごちそうさまでした too. welcome gained 上がって／入ってください, どうぞ中へ and the 寒かったね／お疲れさま prefixes. In soy, しょうゆを is now its own grid with 入れる, 大さじ３杯です and 大さじ３だって were added, and the prefixes that differed only by a comma were removed. The 箸渡し note now explains 骨上げ and separates it from 渡し箸 (readings pinned to こつあげ, わたしばし). peel now says the vegetables are cut, and both meat and vegetables are stir-fried. The recipe's ★ tip is now optional (味が濃いのが苦手な人は…), so the non-salty path using the full 大さじ３ agrees with it. help_yes no longer asks about the new plates, which went unanswered; the option no longer mentions 箸置き, so 箸置き is no longer a teach word. doorbell: 「来たよ。うー、寒っ」. walk is now in the present tense (送っていく, 歩く). g-toori-ni now covers the dictionary form for what is about to be done, and 〜の言うとおりだ.
