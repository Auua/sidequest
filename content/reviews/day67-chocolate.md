# Review: day67-chocolate

prompt: content/REVIEWING.md · input: review/day67-chocolate.md

No Gemini in Build 10 (Anna): the controller does the language review and records it with its decisions below.

## Author notes

Written by the implementer (Claude, agent E), 2026-12-24. All quest lines `source: authored`. Readings read line by line in the export; popup senses checked in the `(teach)` rows.
- Scene: Thu 4 Feb, 六時半, 駅前のデパート 八階 催事場 バレンタインフェア (away depato; all profiles; C T; ruling 5). The team's box: three choices shown by デパートの店員 — 二十個入りの詰め合わせ (二千円, individually wrapped), 板チョコ三枚の箱 (千八百円, break it up yourselves), a famous shop's tin (二千百円, over budget → tin_over → pick_again). Flag office_choco = assorted | bar. Receipt kept (pooled money). Ice pack (保冷剤). Then f-m: 本命チョコ for ハルト; others: 友チョコ for 佐藤さん and 中島さんち; male players hear of 逆チョコ. Everything nice is 四千円以上 → handmade on Saturday (day 69) in every profile.
- Grammar: new g-dore (staff_echo どれがいいか, staff_show どれも, pick/pick_again どれになさいますか／どれにしようかな, corner どれがいいかな; typed staff_hi どれがいいですか). New g-adj-adverb (sign/staff_tin 早く売り切れる, staff_wrapped きれいに包んで, staff_bar 小さく割って — 割る rather than the brief's 切る, since bars are broken by hand —, arrive 楽しそうに選んで). Review g-rashii-tenkei (arrive: いかにもバレンタインらしい). Note examples are Tatoeba: g-dore 236517, 137394, 2250598; g-adj-adverb 82856, 88321, 224096.
- Etiquette slip (receipt): throwing away the receipt for money collected from the team → receipt_again. Hedged.
- Branches (R15): staff_hi — a plain おすすめはありますか／会社で配るチョコを探しているんですが → staff_echo (どれがいいか). cold_q accepts any realistic time (すぐ／近い, 十分〜一時間): the scene doesn't pin it.
- Pins: 飾る s1, 割る 1208000 s3, 残り, 伝わる s4 (feelings), ごほうび s2, 逆チョコ, お持ち歩き authored gloss; readings merge ごほうび, 保冷剤, all the チョコ compounds; 十分 じゅっぷん (accepts only). The sign has no weekday parentheses (（月）（日） read つき／ひ).
- Probes (real JMdict, /tmp/sidequest-w10e, not committed): 80 (40 staff_hi incl. どっちがいいですか, これをください, 見ているだけです rejected; 40 cold_q). 74/80 first run → added 十分 reading, すぐです／近いです, 〜だと思います: 79/80 (miss: にじっぷん, a variant reading).
- 19 nodes, 21 teach words.

## Decisions

(controller's language review)

## Claude review (2026-12-24)

- f-m `close` variant: 「ハルトのチョコは、土曜日に作ろう」 → 「ハルトのチョコは、手作りにしよう。土曜日に、まず練習だ」 (day 69: Saturday is a practice batch; 生チョコ keeps ~3 days, so the 本命 is made nearer the 14th).
Set `review: ai-checked`.
