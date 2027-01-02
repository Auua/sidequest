# Review: day252-gifts

prompt: content/REVIEWING.md · input: review/day252-gifts.md

No Gemini in Build 36: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; station `away: station-shops` 昼, Sun 8 Aug, 立秋 (ruling 8; C T), dialogue presentation; no variants (the player is polite to both speakers, no first person; the 会長さん calls her お隣さん, as on day 244). 26 nodes.
- Facts: nothing yet for 父 himself among the souvenirs (canon 244); he says 「何もいりません」 every year (196/202); he will go round the 田んぼ and the river with 陽太くん (245); the idea comes from the 会長さん's 手ぬぐい (244). New canon: a 手ぬぐい shop in the middle of the 商店街 (unnamed), walls hung with countless patterns; the 会長さん's 手ぬぐい all come from there; two 田んぼ patterns (白地に金色の稲穂 | 紺地に白いとんぼ), 綿一〇〇％, 一枚 千百円（税込）; wrapped in 和紙; wash once before use; the cut ends fray (snip the threads).
- Flag set: `papa_tenugui` = inaho | tonbo (c_pattern), for week 37 (父 can be shown using it).
- Slip: c_pay option 3 (asking for a discount) → feedback → pay_slip (店の人: うちは値札どおりで) → the two paying options. Etiquette hedged (ordinary shops vs flea markets). Not a repeat of day202's opening-the-packaging slip.
- Typed: q_price (to the 会長さん: 昔は百円もしなかった). Probe with the real JMdict: 41 inputs, all as expected.
- Targets (nodes every profile sees, on every path): g-kirenai on n_shop (数え切れないほどの柄) and n_choose (なかなか一枚に選び切れない); g-tara-dou on kaicho_tara (田んぼの柄にしたらどうだい) and kaicho_think (思い浮かべてみたらどうだい) — casual suggestions from an old man, as the note describes (どうだい is his かい／だい register). New vs day91, day175 and day44.
- Pins: 柄 1508300/1, 一面 1166870/2, 端 1581610/1 (reading はし), ご覧 1270760/3, 迷う 1532710/2, 吸う 1228260/3, しまう 1305380/3. Readings: 一面, お父様, 稲穂, 値札.
- Sources: authored.

## Claude review (2027-01-01)

Read in full. No changes. The 会長さん keeps かい／だい as an older speaker; the price is fixed (no haggling); flag papa_tenugui. Set `review: ai-checked`.
