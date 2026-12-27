# Review: day190-pharmacy

prompt: content/REVIEWING.md · input: review/day190-pharmacy.md

No Gemini in Build 28: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; station `away: pharmacy` 夕方 (ruling 2; C T). 26 nodes, 22 teach words; no variants (no first person in speech; narration 私 in c_cold).
- Choices for ruling 2: 六時半 after work, throat parched (carries on from day190-input-screen); the same pharmacy and unnamed 薬剤師 (canon 68/129/148). 経口補水液 vs sports drink, hedged as over-the-counter advice: sports drink for ordinary sweat; 経口補水液 (more salt, less sugar) for when already unwell (heatstroke signs, upset stomach), not a lot every day when well; drink before thirst, a little at a time; ice-cold in one go can chill the stomach | air-conditioned rooms are dry (choice, both fine). She buys one of each (typed; one-kind answers branch and the 薬剤師 suggests the other) and a bag of 塩あめ to hand round at work tomorrow (鈴木さん forgot lunch: exam stress, not ill). ¥160 + ¥230 + ¥230 = 六百二十円.
- Slip: c_wait option 3 (opening the drink before paying) → 薬剤師: お会計がまだですので…; if unwell, say so → c_wait_again (two apologies).
- Targets: g-shitte-iru on pharm_explain (名前は知っていても…知らない方も多い) or pharm_know (もう知っていらっしゃるかもしれませんが), one per path from know_q, and on pharm_suzuki (意外と知らない方が多い) or pharm_share (名前は知っていても); the ask itself is ご存じですか (the note's polite form for a customer). g-sugiru on pharm_sugiru (飲みすぎる／多すぎる, every path) and pharm_cold (冷やしすぎた). g-naide on pharm_naide (渇くまで待たないで、少しずつ, every path). New situations vs day32 (年越しそば, the singer).
- Pins: 経口補水液, 塩あめ, こまめ (glosses); 具合 1592500/2 (health), 寄る 1219680/3 (stop by), 周り 1604290/3 (people around), 会計 1198430/4 (payment). Readings: 熱中症, 念のため, いざという時 (merged), 日 ひ (汗をかく日: kuromoji read び), prices.
- validate warnings kept: 経口補水液／塩あめ (glosses), 六時半／六百二十円 (merged), 意外と (not taught), せる (お待たせ split).
- Sources: all authored.
- Probe (real JMdict, f-m): know_q 40 inputs: いいえ／いえ + 知りません／よく知りません／あまり知らないです／知らない(です)／わかりません／存じません／初めて聞きました(見ました)／名前は(だけ)知っています(ます, けど)／聞いたこと(は)あります／見たことはあります／知りませんでした: accepted; はい、知っています／知ってます／飲んだことあります／ええ、知っています: branch; bare はい, bare いいえ, 知っていません rejected (as intended). buy_q 40 inputs: 両方(ください／お願いします／にします／とも／で／をください／もらいます／いただきます)／一本ずつ(ください／もらえますか)／1本ずつ／二つとも／二本／スポーツドリンクと経口補水液を一本ずつ(kana too): accepted; スポーツドリンク…／経口補水液… (を一本ください, にします, だけ, でお願いします): branches; 水をください, どちらでもいいです rejected. 0 unexpected.

## Claude review (2026-12-27)

Read in full; 経口補水液 vs sports drink correct; g-shitte-iru, g-sugiru, g-naide natural. No changes. Set `review: ai-checked`.
