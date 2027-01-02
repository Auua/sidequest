# Review: day31-kaidashi

## Author notes

Written by the implementer (Claude, Opus), 2026-12-23. No Gemini in Build 5; the controller adds the language review.

- Sources: all lines authored (no Tatoeba sentence fitted the shop); grammar-note examples are Tatoeba (ids in the note).
- Facts: Wed 30 Dec, 昼, 実家の近くのスーパー in 母's car; car park and shop packed (the news: shops busy). osechi_dish (day 22): datemaki → 卵とはんぺん, two rolls, 卵を十個も; nishime or unset → れんこん、ごぼう、にんじん、里芋, 野菜を三キロも (父 likes it too). New canon: 紅白のかまぼこ 一本千二百円 (dearer than last year; only at year end); the last pack of 黒豆 (an older woman reached for it too; 母 buys dried beans and cooks them at home anyway); a thirty-minute queue at the レジ; tomorrow (大晦日) they pack the 重箱 together; today they make what they can ahead.
- Grammar: g-ryou-mo (new, vault "Maara＋も (jopa, perati)") on list_datemaki／list_nishime, price_q's typed 千二百円もするの？, price_plain, queue (三十分も並んだ), car. Review: g-te-oku (作っておこう).
- Etiquette: letting the other shopper have the last pack (hedged); kuromame_again offers handing it over or asking 母.
- Typed: price_q takes 千二百円も(する／するの／するんだ／するなんて) with えっ／うわ／高い！ openers and 一本で／かまぼこが; digits work (1200円, 1,200円). A plain 高い (高いね, 高すぎる, 去年より高いね, 千二百円は高い…) branches to price_plain, where 母 models the も form. A bare 千二百円, 安い and wrong amounts are out.
- Engine note: kuromoji fuses おせちの into おせ＋ちの, which defeats the Build-5 おせち merge; the quest writes おせちに／おせちを／おせちには only (see agent report).
- Probe (real JMdict, /tmp/sidequest-day31-kaidashi, f-m): 43/43 after one widening round.
- validate warnings kept (header comment): merged numbers, 作れる, せる.
- Length: 19 nodes; 22 teach words across paths (about 20 on one path).

## Claude review (2026-12-23)

Read in full; no changes. Set `review: ai-checked`.
