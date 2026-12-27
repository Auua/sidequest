# Review: day230-yukata

prompt: content/REVIEWING.md · input: review/day230-yukata.md

No Gemini in Build 33: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; 昼 at the デパート (`away: depato`), Sat 17 July (ruling 7; news 230 headline only). 25 nodes. Male variants only where the 浴衣 differ (staff_you: 男性の浴衣; n_two: 縞／無地; c_pick's options). The player is casual to 藤井さん with no first person and polite to the 店員.
- **Review Focus 3:** every profile buys one; male players a men's 浴衣. 藤井さん: 紺 with white あさがお (controller ruling), chosen over 白地 with red 金魚. The player's two (my choice): 水色に白い撫子 | 黒に色とりどりの花火 (female); 紺の細い縞 | グレーの無地 (male). Flag `yukata_pattern` (nadeshiko | hanabi | shima | muji) for the 花火大会 quest (day 237).
- Slip: c_wrap option 3, right over left (左前) → the 店員 (亡くなった方にお着せする時の着方) → c_wrap_again (left over right only). Etiquette note hedged (「縁起が悪いと感じる人が多い」), and it says the rule is the same for men and women.
- Typed: q_whose (whose is the navy one?) → 藤井さんのです; a grid of 10 prefixes (それは, こちらは, 紺のほうは, あさがおのほうは …) × 6 cores (藤井さんの(です), こちらの方のです, この人のです, 連れのです, 後輩のです), plus 藤井さんのものです, 藤井さんが選んだものです, こちらの藤井さんのです, kana こちらのかたのです. Probe (real JMdict): 30 natural right answers and 14 wrong ones (私のです, 僕のです, 藤井さんです, bare 藤井さん, はい, お客様のです, …), 44 probes, 0 mismatches after listing こちらのかたのです (kana かた has homophones).
- Targets (all-profile nodes; the test checks every profile):
  - g-kata: fujii_first (着方も、帯の結び方も), staff_kata (着方と帯の結び方の紙), staff_right (浴衣の正しい着方). New vs day31/49.
  - g-gatai: fujii_two (どっちも捨てがたいです), n_two (どちらも捨てがたい; base and male variant both teach it). 捨てがたい is the "too good to give up" use between two choices; new vs day132.
  - g-no-mono: staff_till (紺のほうは、どなたのでしょうか), staff_mine (もう一枚のほうが、お客様のですね), fujii_bag (私のを、間違えて持って帰らないで). The player's typed answer is not counted (R22).
- Pins checked in the export: 帯 1410410/1 (おび), 柄 1508300/1, 紺, 無地, 縞, 着付け 1653870/1, 合わせる 1284480/3, 捨てる 1322320/3 (to give up), 包む 1584060/1, 目移り, 羽織る, 色とりどり, 撫子 1673800/1, お買い上げ 2407630 (merged), 反対 1480670/2, ご覧 1270760/3. Readings: 一人 ひとり, 羽織っ (base 羽織る), （笑） わら.
- validate warnings kept: merged prices, 三十三度, 八階, 三点; per-profile pins that match no word in the other profiles.
- Sources: authored.

## Claude review (2026-12-27)

Read in full. No changes. 藤井さん's 紺 with white あさがお; the 左前 slip and its correction are right. Set `review: ai-checked`.
