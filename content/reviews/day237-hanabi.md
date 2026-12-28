# Review: day237-hanabi

prompt: content/REVIEWING.md · input: review/day237-hanabi.md

No Gemini in Build 34: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; station slot `away: riverside`, 夜, Sat 24 July (ruling 7; controller rulings). 29 nodes. Base text = f-f, m-f, m-m (藤井さん and 美和さん); f-m = `when: { player: female, partner: male }` variants (ハルト, casual). No male variants needed (the player is polite to 藤井さん and 美和さん).
- **Review Focus 1:** 六時半 at the 東口 (open), the spot under the big 桜 by the second 橋 (dote, as day 232), 七時半 and 約八千発 (first), the finale before 八時半 (finale). The top of the 土手 free and packed (first come). No 一万発.
- f-m romance peak (light): ハルト sees the 浴衣 (the pattern was secret, canon 230): c_greet's f-m options route to b_nade / b_hanabi → h_nade | h_hanabi | h_plain (unset); he takes her hand in the crowd (crowd), 来年も、その次も (talk), partner +1 (c_talk), hand in hand to the station (close). validate warns the five f-m-only nodes are unreachable in the other profiles (by design, noted in the header).
- Typed q_ramune: number pinned by yatai (三人分 / 二人分). Grids: ['', ラムネ, はい、] × {N本ください, N本お願いします, N本でお願いします, N本, N本です, N本ちょうだい, Nつください, Nつお願いします, Nつ} and [ラムネを, はい、ラムネを] × the same minus です／で forms. Probe (real JMdict): 50 inputs, run for f-f, m-m and f-m. Others: all 三本 forms accepted incl. 3本ください, ３本ください, さんぼんください, ラムネ、三本, えっと、三本ください, 三本下さい; rejected: every 二本 form, 一本ください, 四本ください, 六百円, ラムネください, はい. f-m mirror: all 二本 forms incl. 2本, にほんください accepted; 三本 forms, 一本, 四本 rejected.
- Slip: c_photo option 1 (phone up over her head to film) → 後ろの人 → c_photo_again (two). Etiquette hedged (most people keep it at chest height).
- Targets (nodes every profile sees): g-de-ga-arimasu on walk (今夜は河川敷で花火大会があるので…; no variants); g-gimonshi-mo-nai on nothing (前に人が多すぎて、川のほうは何も見えない; no variants); g-yori-hou-ga on move (ここで背伸びして見るより、橋のほうへ少し歩くほうが…) and back (今すぐ駅に向かうより、少し待ってから帰るほうが…), base and f-m variant both teach it. New vs day60/139/69/54 and this afternoon's kitsuke.
- New canon: 美和's father carried her on his shoulders at these fireworks every year; ハルト in a T-shirt (no 浴衣).
- Pins/readings: 柄 がら 1508300/1 (kuromoji read え), 十分 じゅっぷん, 二人 ふたり, 二人分, 三人分, 間 あいだ (人の間), 開い→開く ひらく 1202440/2 (bloom, spread out), 向かう 1604800/2, やばい 1012840/3 (amazing), 改札 1200840/2 (ticket gate), すげえ merged with a gloss (as earlier ハルト quests), 河川敷 1613780, 八千発 はっせんぱつ.
- validate warnings kept (header): merged times and prices (not taught), ハルト, Tシャツ, unreachable f-m-only nodes.
- Concern for the controller: day236-haruto-plan (agent E) says ハルト "goes to the 土手 early"; this quest keeps canon 230 (they meet at 東口 at 六時半 and walk to the 土手 together) and never says whether he went earlier. If E has him holding a spot, dote/nothing/move would need a small f-m change.
- Sources: authored.

## Claude review (2026-12-28)

Read in full. One change: the spot is just downstream of the big 桜 (as chosen on day 232 to keep the branches out of the sky), so the people's heads, not the 桜 leaves, block the view (text, hints and EN; 葉っぱ no longer taught). 七時半, 約八千発, 東口 六時半 agree with the rulings. Set `review: ai-checked`.
