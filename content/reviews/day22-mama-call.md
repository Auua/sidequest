# Review: day22-mama-call

No Gemini in Build 4 (Anna, 2026-12-23): the controller's language review goes below the author notes.

## Author notes (agent C, Claude Opus, 2026-12-23)
- Sources: all lines `source: authored` (a family phone call; Tatoeba has no fitting おせち／重箱 lines). Grammar-note examples from Tatoeba (147638, 223172, 170869).
- Scene: Mon 21 Dec night; 母 phoned on Sat 19 Dec (day20-nengajo), so the player wonders why she calls again; 父 finished his 年賀状 on Sunday (he said 明日書きます on Saturday). The おせち: made on the 30th and 大晦日, packed into the 重箱 on 大晦日's night and kept in a cold room → keeps through 三が日 (the brief's と sentence). In the fridge: two or three days. return_day read lightly (31 → ready when she arrives; else they cook together on 大晦日).
- Grammar: g-to-shizen (new, vault "～と (aina kun, väistämätön seuraus)"): 母's lines (朝になると凍っている, 十二月になると寒くなる, 重箱に詰めて…置いておくと持つ, 冷蔵庫に入れると持つ) and two typed targets: 夜になると、すごく寒い; 冷蔵庫に入れると、何日ぐらい持つ？ (と in a question). Plain answers (うん、寒い; 何日ぐらい持つ？; たら／なら／ば conditions) are correct Japanese and branch to 母's modelling line. Review g-futsuu-gimon, g-te-oku.
- Etiquette: osechi_what option 3 (おせちは要らないかな。あんまり好きじゃないし) → osechi_again with the two dishes (with ごめん).
- Flags: sets osechi_dish = datemaki | nishime (for week 5); reads return_day.
- Pins: 持つ 1315720 s4 "to last, keep" (so 持つ is used only in that sense in this quest), 伊達巻 s2, 焼く s2, 急に s2, 代わり s3, ひく 1169250 s6, 切る s4, おせち 2122790 + おせち料理 merge (kuromoji splits おせ＋ち as a verb).
- Probes (real JMdict, f-m and m-f, /tmp/sidequest-day22-mama-call): 85/85 as intended after one fix round (added すごい寒い, めっちゃ寒い, 本当に寒いの, どのくらい持つの, 何日持つの in the branch, ねえ、 prefix). Intended misses: うん, はい, 寒くない (against the cold spell), 寒いです (polite to her mother; arguably fine — controller's call), bare 夜になると, 冷蔵庫に入れると alone, 冷凍できる？.
- 23 nodes; 26 teach words (21 on the main path).

## Controller language review (Claude, 2026-12-23; no Gemini)

Read every line, option, accept grid, variant and hint; checked flags and canon.

**Decisions:** none needed. ～と (夜になると, 冷蔵庫に入れると, 置いておくと) is natural in 母's voice; return_day 31 path handled. Rejecting 寒いです (too polite to her mother) and 寒くない (contradicts the cold wave) is intended: kept.
