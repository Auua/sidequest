# Review: day251-takkyubin

prompt: content/REVIEWING.md · input: review/day251-takkyubin.md

No Gemini in Build 36: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; konbini 夕方 五時, Sat 7 Aug (ruling 7; C T), dialogue presentation; the regular clerk (接客敬語), narration without 私, no variants. 24 nodes.
- Facts (controller ruling): the two 焼き菓子 boxes (canon 244) go ahead by 宅配便 to arrive Thu 12 Aug; the 羊羹 (fridge) and the 金魚飴 (suitcase pocket) go by hand. 母's LINE this morning: 十二日（木）なら、一日中うちにいるわよ. New canon: the box from an online order (day251-clean), the old slip peeled off, the gap stuffed with the depato paper bag | a レジ袋 (not tracked), 品名 「菓子」, 六十サイズ 千三百八十円 (fictional, no company named), the お客様の控え with a tracking number.
- Flag set: `takkyubin_slot` = gozen | yugata (c_time), read by day252-mama-call.
- Slip: c_write option 3 (filling in the 伝票 at the till with two people queuing) → feedback → write_slip → the two step-aside options. Etiquette hedged.
- Typed: q_date. Accept 十二日 / 八月十二日 / 木曜日 families (+ お願いします／お願いいたします／にします／がいいです; also 十二日の午前中／夕方でお願いします, the slot then picked in c_time). Branch 十三日 / 金曜日 → date_13 (her own travel day; 父 at the 改札, maybe no one in; a late parcel) → q_date. Probe with the real JMdict: 44 inputs, all as expected; misses: 十一日, 十日, 十四日, 水曜日, 明日, いつでもいいです, 午前中でお願いします (no day), 十二時, はい, お願いします, 十二日の夜.
- Targets (nodes every profile sees, on every path): g-komu on open (二つとも詰め込んできた), n_fill (すきまに詰め込んだ), n_write (住所を書き込んだ); g-darake on n_box (古いテープだらけ) and n_peel (はがしたあとだらけ). New vs day96, day91 and day251-clean.
- Pins: 控え 1279050/3 (copy, stub), 承る 1349440/2 (receive an order). Readings: 依頼主 いらいぬし, 時間帯, 端 はし (merged / fixed).
- Sources: authored.

## Claude review (2027-01-01)

Read in full. No changes. The parcel arrives Thu 12 (flag takkyubin_slot); 13 is rejected for good reasons; the 羊羹 and 金魚飴 go by hand. Set `review: ai-checked`.
