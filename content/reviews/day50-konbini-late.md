# Review: day50-konbini-late

prompt: content/REVIEWING.md · input: review/day50-konbini-late.md

No Gemini in Build 8 (Anna): the controller does the language review and records it with its decisions below.

## Author notes

Written by the implementer (Claude, agent C), 2026-12-23. All lines `source: authored`; the new grammar note's examples are Tatoeba sentences (g-sasete-kudasai: 164377, 83843, 146817). Readings read line by line in the export; popup senses checked in the `(teach)` rows with the real JMdict.

- Scene: Mon 18 Jan, 九時半, the town konbini (the regular clerk, `店員`), all profiles; after the first overtime night of the crunch (day50-crunch). A late dinner (bento choice not tracked), heated at the till as on day 1 (温めますか).
- Grammar: new g-sasete-kudasai. Show before you expect: a high-school student (`高校生`, walk-on) asks トイレを使わせてください just before she needs the toilet too; then she types her own, more polite request (お手洗いを使わせていただけませんか). Also back (使わせてもらえて, with g-sasete-moraemasen-ka) and keep's second option (ここに置かせてください). Review: g-nakucha-nakya (outside: 起きなきゃ).
- The sign (document): お会計前の商品を持って、トイレに入らないでください／トイレをご利用の際は、店員に一言お声がけください — the basis of the etiquette slip (basket: going in with the basket → basket_again with the two good options). Option `en` neutral ("It'll only take a minute. I'll go in with the basket.").
- ask accepts the target family and the borrowing family (お借りしてもいいですか, 貸していただけませんか, 使ってもいいですか, お借りします) in one list: same direction, so no branch; hints steer to the target. Prefix (お手洗い／トイレ, with or without を, ちょっと) × ending.
- warm: お願いします／はい goes on; 大丈夫です／そのままで branches to no_warm (she heats it at home; the clerk adds chopsticks). The closing line fits both paths.
- The regular clerk remembers her coming in late lately (いらっしゃいますね; お体に気をつけてくださいね).
- Pins: 会計 1198430 s2 (as day 1), 寄る 1219680 s3 (to stop by), 奥 1179320 s1 (the back; the lookup gave 奥さん), 貼り紙 1427820 s2 (notice). Readings: 入ろう はいろう (base 入る; kuromoji read にゅうろう), 九時半, 一言, 右側. I avoided 一言声をかける (kuromoji reads 声 as ごえ there).
- validate warnings kept: 九時半 (merged time), せる (causative auxiliary), お忙しい, お待ち, お気 (honorific forms without a JMdict headword; furigana correct).
- Probes (real JMdict, /tmp/sidequest-day50-konbini-late, not committed): 76 probes (40 ask, 36 warm), wrong ones included. First run 73/76: particle-less トイレ使わせてください／トイレ貸してください and お手洗い、使わせて… missed; the accept became a prefix × core grid with and without を. Final 76/76.
- Length: 22 nodes; 21 teach words.

## Decisions

(controller's language review)

## Claude review (2026-12-23)

Read in full; no changes. Set `review: ai-checked`.
