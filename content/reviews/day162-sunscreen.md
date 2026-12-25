# Review: day162-sunscreen

prompt: content/REVIEWING.md · input: review/day162-sunscreen.md

No Gemini in Build 24: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles, town slot `super` 夕方 with `spawn: station` (first town slot after the showroom away slot; ruling 2; C T). On the way home, before taking the bike out of the 駅前駐輪場; her arms still a little red from Saturday's ride (day 160). Matches news 162 as relayed (near-midsummer UV on clear days, strongest 十時〜二時, many skip sunscreen as it isn't hot yet, hats and sunscreen for cyclists). 19 nodes, 21 teach words. No variants (no first person).
- Targets (day-162 repeats, every profile, no variants): g-ni-tsuite (ask: 日焼け止めについて、ちょっと伺いたいんですが), g-wo-chuushin-ni (staff_hi: 十時から二時ごろを中心に、紫外線がとても強くなる), g-soretomo (type_q: クリームになさいますか、それともスプレーになさいますか; the typed question itself).
- Etiquette: tester option 3 (opening a product box to smell it) → tester_slip (the 店員 points to the tester) → tester_again (two remaining).
- Typed (R15): type_q クリーム → cream (accept); スプレー → spray (branch 1); both → both (branch 2), each with decision forms (にします／でお願いします／をください／がいいです／にしようかな／でいいです／のほうに／にしておきます／で大丈夫です). どちらでも, おすすめは, bare はい in no list. Probe with the real JMdict: 40 answers (18 cream, 14 spray/both, 8 wrong); three misses fixed (にしておきます／にしときます, で大丈夫です), then 0 unexpected.
- New canon chosen: SPF三十・PA＋＋＋ enough for the commute, 五十 for long days outside, sweat/water-resistant; cream ¥880 | spray ¥1,100 | both ¥1,980 (not tracked); reapply every two or three hours when sweating; a hat helps.
- Pins: 防ぐ 1520190/1, 肌 1476450/1, 寄る 1219680/3 (stop by), 塗り直す authored gloss (JMdict only "repaint"). Readings: SPF えすぴーえふ, PA ぴーえー (kuromoji read PA as ぱ), 手の甲, 日焼け止め, prices.
- validate warnings kept: 六時半, 二十分, the prices, 二、三時間 (merged numbers; not taught), SPF／PA (Latin letters, no entry).
- Sources: all authored.

## Claude review (2026-12-25)

Read in full in every profile; checked against canon (days 37, 149, 158, 160, 161: the agenda, the gym visit in January) and news 162–163; `gym_member` has a fallback; no changes. Set `review: ai-checked`.
