# Review: day167-shrine-fest

prompt: content/REVIEWING.md · input: review/day167-shrine-fest.md

No Gemini in Build 24: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles, station `away: town-shrine` 昼 (ruling 7; C T). 28 nodes, 30 teach words. Variants only on 蓮くん's ren_run and ren_got (お兄ちゃん for male players); they teach nothing.
- Targets (every profile, no variants, every path):
  - g-tari-tari-henka: n_tari (玄関を行ったり来たり), kingyo (しゃがんだり立ったり; narration), mikoshi_go (上がったり下がったり; narration). All alternation; no rain (news 167: fine).
  - g-nanka-nante: f_nante (金魚すくいなんて、小学生の時以来), s_nanka (私なんか、もう目が悪くて: modest), n_nante (一人で金魚をすくうなんて: surprise after a plain-form clause).
  - g-ue-ni: s_greet (お天気がいい上に、風も気持ちいい), tako_man (大きい上に、中がとろとろ: sales talk), f_ue (人が多い上に、暑い: bad on bad, then けど).
  New situations vs day115-kaika, day97-relatives, day113-dress.
- Etiquette: mikoshi_pick option 3 (crossing in front of the お神輿 for a photo) → mikoshi_slip (佐藤さん) → mikoshi_again. Distinct from day 157's stopping-on-the-path slip.
- News 167 matched: 例大祭 Sat–Sun, about 三十 屋台, the お神輿 leaves at 十一時 and goes round the 駅前 street, fine.
- Day167-sato (agent F) compatible: 佐藤さん stays on at 十二時半 (not going straight home), buys nothing here (no 風鈴).
- Typed: tako_order (六個入り / 十個入り, also 六個／十個, 〜の, 〜のやつ, たこ焼き(の)〜, × を一つ／ください／で／にします／を二つ…; both sizes go on). Probe with the real JMdict: 56 answers (46 expected, 10 wrong), 1 left out on purpose (じゅうこいり, nonstandard). Engine note: pure-kana 〜こいりください without を tokenizes いり as the verb いる and missed the kanji grid, so ろっこいりください／じゅっこいりください are listed as plain accepts. 六個入り／十個入り are not merged in `readings:` so digits (6個入り) match.
- Readings fixed after export: 一回 いっかい, 一人 ひとり, 行っ (行ったり, not おこなったり), 破れる／破れ やぶれる (not 割れる), すくえ.
- Pins: 破れる 1471210/1, 回る 1604300/3; glosses 金魚すくい, ポイ, お神輿, 例大祭.
- validate warnings kept: ポイ, お神輿, 例大祭, 金魚すくい "not in dictionary" (gloss pins shown on cards), prices, times and counters with pinned readings, すくえる in a hint.
- s_old adapted from tatoeba:2353863 (お神輿には、移動できる神社のような意味がある). Everything else authored.

## Claude review (2026-12-25)

Read in full in every profile; 高橋さん's Kansai is right; checked against canon (藤井さん's orange juice, まるや, 蓮くん, 中島さん) and news 166–167; compatible with day167-sato (佐藤さん stays on at 十二時半). No changes. Set `review: ai-checked`.
