# Review: day38-nanakusa

## Author notes

Written by the implementer (Claude, Opus), 2026-12-23. No Gemini in Build 6; the controller adds the language review.

- Sources: all lines authored (Tatoeba has no 七草 sentences). Facts checked against common knowledge of the custom: 春の七草 (せり・なずな・ごぎょう・はこべら・ほとけのざ・すずな・すずしろ; すずな＝かぶ, すずしろ＝大根), eaten on the morning of 7 Jan for 無病息災 and to rest the stomach after New Year food.
- Scene: Wed 6 Jan, 夕方, 駅前のスーパー after the kickoff. A 七草 corner at the entrance (sign: 一月七日は七草がゆ, 春の七草セット 三百九十八円, 二、三人分). She remembers 母 making it but not why. The clerk (店員, 接客敬語) explains (召し上がる方が多い, 無病息災, 胃を休める), the seven names, asks ご自分で作られますか (typed; "never made it" branches to first_time), the recipe from cooked rice (煮る, ゆでてから, 刻む), いくつになさいますか (typed; 二つ branches to two_packs: one for 佐藤さん), leftover herbs in miso soup.
- Choices: the clerk rather than 佐藤さん (佐藤さん was at the supermarket on 冬至, day 23); the etiquette slip is a casual ねえ、これ何？ to a clerk. The quest reviews today's kickoff keigo in a shop register (召し上がる, なさいますか, 作られますか); no must-teach target in the coverage map.
- Pins: 七草 1319400 s1, 休める 1227570, かぶ 1499280 (蕪, not 株), the herb names to their JMdict entries (ほとけのざ s2, the 七草 plant), 刻む s1, 寄る s3. Readings: the herb names merged (せり with base 芹: kuromoji took it as せる), 一月七日 なのか, 三百九十八円 さんびゃく, 一パック ひとぱっく, 方 かた.
- Probe (real JMdict, /tmp/sidequest-day38-nanakusa, f-m and m-f): 74/74 after one round (added 作ってみる／作る, 作ったことないです, 一個／二個). Rejected on purpose: はい, いいえ, 食べます, 召し上がります (her own action), わかりました (cook_q); はい, ください, 三つください, いくつですか (how_many). いいえ alone is in neither list (see the YAML note).
- validate warnings kept: 一月七日, 三百九十八円, 一パック (merged), 過ごせる／せる (potential).
- Length: 17 nodes; 11 teach words on the main path, 13 in all.

## Claude review (2026-12-23)

Read in full; no changes. Set `review: ai-checked`.
