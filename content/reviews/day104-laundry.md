# Review: day104-laundry

prompt: content/REVIEWING.md · input: review/day104-laundry.md

No Gemini in Build 15: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles, station `away: coin-laundry` 夕方 (ruling 7; T). The coin laundry of day 41 (same prices: 毛布コース 千円 七十分, 百円玉; the same owner). She washes the winter 毛布 and 布団カバー before putting them away; the big machine is in use by a young man who just graduated and is moving to 大阪 for his first job (week 15 news: moving, graduations); offering to take his washing out for him is the slip; typed: what she's washing, and congratulations. 28 nodes, 20 teach words.
- Grammar: g-betsuni-nai (note from day104-cafe-date; ruling 9): owner_in 別に謝らなくていい, man_moving 別に大変じゃない, man_worry 別に心配いらない (also the wait_reply option 別に急いでいないので). Review: g-te-oku (why: 洗っておきたい).
- Typed nodes and probe (real JMdict, /tmp/sidequest-day104/): 65/65 as intended. what_q 40 probes (毛布と布団カバー(です)／either order／毛布とカバー／〜を洗いに来ました, 冬の・冬に使った openers, kana; a single item branches: 毛布 → owner_blanket, 布団カバー → owner_cover; misses: 服, 洗濯物, シーツ, 布団, タオル, wrong pairs). congrats_q 25 probes (ご卒業／卒業／ご就職／就職おめでとうございます, both, with 頑張ってください, kana; casual おめでとう／卒業おめでとう accepted (an older stranger may say it warmly) — the reviewer may prefer to make them a miss; misses: ありがとうございます, 頑張ってください alone, すごいですね, お疲れ様です).
- Etiquette: wait_reply option 3 「じゃあ、終わったら、私が出しておきますね。」 → wait_again (two ways of waiting). Hedged: long-abandoned washing → ask the staff (day 41).
- Reads laundry_done (day41-laundry; true → owner_knows remembers January; unset → owner_new).
- Pins: しまう 1305380/3 (put away), 残り 1304480, 干す 1603510/1, 正直 1377590/2 (honestly), 時間どおり 2103620 (merged); authored gloss 布団カバー. Readings: 十分 じっぷん, 方 かた, 布団カバー, 押し入れ, 卒業式, 一月, prices.
- Warnings kept (commented): 布団カバー, 洗える, せる, ピーッ, 十枚, 七十分.

## Claude review (2026-12-24)

Read in full; no changes. Set `review: ai-checked`.
