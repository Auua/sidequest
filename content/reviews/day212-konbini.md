# Review: day212-konbini

prompt: content/REVIEWING.md · input: review/day212-konbini.md

No Gemini in Build 31: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; town konbini 夕方 六時半 (ruling 3; C T). 21 nodes, 25 teach words; no variants (narration without 私; the player polite to the clerk).
- Choices for ruling 3: too hot to cook after the 真夏日; a お弁当, a pack of 麦茶 tea bags (two left at home; one into the jug before bed), the blue soda-flavoured 棒アイス she often buys here in summer, a box of 冷却シート (last night she kept waking). ¥1,230 = 498 + 248 + 86 + 398; she pays ¥1,300, change ¥70. The receipt: お願いします | 大丈夫です (not tracked).
- Slip: c_queue option 3 (going to the newly opened till ahead of the man at the front, who hasn't noticed, under a 「一列にお並びください」 sign) → the clerk: this gentleman was first → c_queue_again (two apologies).
- Typed: warm 「お弁当は温めますか？」 — the hint steers to no heating (she eats after a shower): accept 大丈夫です／そのままで(いいです／お願いします／結構です)／温めなくていいです／温めないでください, with いいえ／いえ, reason prefixes (家で温めるので、／あとで食べるので、), plain forms; branch お願いします／温めてください／温めてもらえますか (→ warm_yes, she has it heated; the clerk keeps the ice apart). Ambiguous いいです and bare はい in neither list (tested as rejected).
- Probe (real JMdict, f-m): 55 inputs, 55 as expected after adding 大丈夫／そのままでいい／温めなくていい／大丈夫、そのままで. Accepted incl. kana (だいじょうぶです, あたためなくていいです, けっこうです), fillers (あ、えっと、), final 。; branch: 9 forms incl. kana; rejected: いいです, はい, いいえ, 温めます, 熱いです, 結構, 冷たいです, 温めないです, アイスください, レシートお願いします.
- Targets: g-temo on open (会社を出ても…夜になっても) and clerk_hi (日が暮れても); g-mae-ni on n_shelf (寝る前に), clerk_sheet (寝る前におでこに貼ると) and close (アイスが溶ける前に); g-yoku-amari on open (あまり涼しくならない), clerk_hi (全然涼しくなりません), n_ice (夏になると、よく買う).
- Pins: 暮れる 1514960/1, 覚める 1206070/1, 並ぶ 1508380/1, 溶ける 1546070/1, 味 1526960/1 (reading あじ: kuromoji み in ソーダ味), お返し 1002640/3, 包む 1584060/2; glosses 冷却シート, 棒アイス. Readings: 晩ご飯 (merged), 入用 いりよう, 一箱, 何度も, 千二百三十円.
- validate warnings kept: merged readings, glossed words, お待ち／お気, むわっとした.
- Sources: all authored.

## Claude review (2026-12-27)

Read in full. No changes. Total 千二百三十円, paid 千三百円, change 七十円: consistent. Set `review: ai-checked`.
