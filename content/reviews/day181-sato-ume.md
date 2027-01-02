# Review: day181-sato-ume

prompt: content/REVIEWING.md · input: review/day181-sato-ume.md

No Gemini in Build 26: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; home 夕方 五時半, Sat 29 May (ruling 7; F). 23 nodes, 21 teach words; no variants (the player speaks polite to 佐藤さん with no first person).
- Matches news 181 (梅雨入り declared today, rain all weekend) and the planetarium at 昼 (the player came home in the rain; 佐藤さん saw her from the corridor window — neutral about who she was with).
- Choices made for ruling 7: the 梅 are 南高梅 green ume from a 和歌山 farm she orders from every year, 二キロ, arriving next Friday (4 June); making it Sat 5 June 十時 at ３０６. Recipe (real home method): equal weight 青梅 and 氷砂糖, one kilo each per jar, so two jars (one hers, one the player's); the ume washed, ヘタ removed and frozen the night before (freezing makes the juice come out faster); layered in the jar; shaken daily; ready in about ten days (mid-June); diluted with cold water or soda (canon 167). The player has no big jar; 佐藤さん gives her a spare 四リットル 保存びん.
- Slip: c_invite option 3 「そうですね……。行けたら、行きます。」 → sato_slip (無理しなくていいのよ) → c_invite_again (two clear ぜひ answers).
- Targets: g-kara-tsukurareru on sato_recipe (お店の梅シロップも、たいてい、この二つから作られているのよ — products in general, the material no longer visible as such) and sato_koori (氷砂糖も、ふつうの砂糖から作られるんだけど); both on every path, no variants. New situations vs day17 (bread flour) and day146 (あんこ from 小豆). Review g-mieru-kikoeru on sato_hi (帰ってくるのが見えたから) and close (雨の音が、また大きく聞こえた).
- Sources: sato_tsuyu is tatoeba:121515 verbatim (梅雨に入りましたね。); the rest authored.
- Pins: 青梅 1750210, ヘタ 1011310 (calyx), ゆする 1584985/1, 割る 1208000/4 (dilute), びん 1491120, 届く 1457200/2, 炭酸 1418530/2, 梅シロップ (gloss). `readings:` merge 降り続い (base 降り続く), numbers and dates.
- validate warnings kept: 五時半／二キロ／一キロ／四リットル／六月五日／３０６ (readings-merged numbers), 梅シロップ (gloss), せる (kuromoji split of 凍らせる; not taught).
- No typed input, so no probe.

## Claude review (2026-12-27)

Read in full (qview, all paths). 佐藤さん's casual voice: sato_tsuyu 「梅雨に入りましたね。」 (Tatoeba, polite) → 「とうとう、梅雨に入ったわね。」 (source adapted; test updated); sato_spare 「四リットルの、ちょうどいい大きさのよ」 → 「四リットル入る、ちょうどいい大きさのびんよ」. g-kara-tsukurareru natural on sato_recipe and sato_koori. Set `review: ai-checked`.
