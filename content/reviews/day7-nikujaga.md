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
