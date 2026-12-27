# Review: day221-super

prompt: content/REVIEWING.md · input: review/day221-super.md

No Gemini in Build 32: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; slot super 夕方 六時半, Thu 8 July (ruling 5; rain, ruling 1). 23 nodes. No variants (the player is polite to the 店員 with no first person).
- The player walked today (rain), so the heavy bags are carried by hand. Rice had run out: a five-kilo bag.
- The 「夏野菜フェア」 (new canon): なす 三本 ¥198, きゅうり 三本 ¥158, トマト 四個入り ¥358, とうもろこし 一本 ¥128 / 三本で ¥348. Corn tips from common shop advice: keep the husk on (sweetness), plenty of brown silk means well-filled kernels, boil with two or three husk leaves left on. 浅漬け: salt in a bag and rub.
- Slip: c_corn option 3 (peeling back the husk to look) → tenin_slip → c_corn_again (two options). Etiquette hedged (most shops; the corn dries; ask the staff). Different from day184's slip (pressing the 梅).
- Typed q_count: every count is fine. 三本 (and 三つ, とうもろこしを三本) → tenin_three (the deal, ¥348); 一本／二本／一つ／二つ／これを(一本)ください → tenin_fewer; 四本〜六本 → tenin_more. Probe (real dictionary, 48 answers): kana, digits, full-width, ください／下さい, お願いします, でお願いします, にします, いただきます, もらいます, 買います, fillers, final ね — as expected. 十本, 三個, はい, いりません, 三本セットで, 三本お願いしますか — misses (no total is quoted on the other paths).
- Targets (all-profile nodes, no variants; checked by the test):
  - g-tochuu: open (会社から帰る途中で、駅前のスーパーに寄った), n_rice (レジに行く途中で、お米の棚の前を通った), n_rain (家に帰る途中で、雨が強くなった). New vs day7 (レジに向かう途中で — a similar till walk, but here with a sudden remembering), day30, day55, day221-research.
  - g-hodo-degree: n_heavy (指が痛くなるほど重い), n_rain (傘をさすのも大変なほどだ).
  - g-yori-mushiro (optional): tenin_tip (サラダよりむしろ、浅漬けにすると、たくさん食べられますよ).
- Pins: 寄る 1219680/3, 皮 1483800/2, 浅漬け 1754090, なす 1195240 (not 成す), お得 1002520/1, ふさがる 1602570/3, とれる 1326990/3; glosses 夏野菜, ひげ (corn silk).
- Sources: authored.

## Claude review (2026-12-27)

Read in full. No changes. Prices and the 三本 deal are consistent; rain all day agrees with ruling 1. Set `review: ai-checked`.
