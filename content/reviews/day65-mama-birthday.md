# Review: day65-mama-birthday

prompt: content/REVIEWING.md · input: review/day65-mama-birthday.md

No Gemini in Build 10 (Anna): the controller does the language review and records it with its decisions below.

## Author notes

- where_q is Tatoeba 11609989 verbatim (どこで買ったの？); other lines authored. g-futsuukei examples: 2969826 もう食べた, 11609989, 12642591 明日は雨が降るそうだ.
- Ruling 2: the scarf arrived 午前中; 父 took 母 for sushi; she phones after; 母 delighted and nearly cries; 父 (stiff polite, as in all earlier calls) confesses he knew. 普通形 throughout for 母 and the player.
- Reads `mama_gift_color`: pink → mama_pink (薄いピンク), navy → mama_navy (紺, 上品), unset → mama_plain (no colour).
- where_q: plain 買った／選んだ／見つけた at the 雑貨屋／商店街／駅前 → shop_ok; polite 買いました → where_polite, where 母 asks for plain speech (家族なんだから、普通に話してよ). Bare 雑貨屋 and the non-past 買います are rejected.
- Review: 伝聞 そうだ in mama_back (雪がちらつくそうよ: the day-65 news says Wednesday cold, maybe snowflakes), てあげる in chichi_reply (買ってあげたかった), てくれる in sushi.
- Etiquette: telling 母 what the present cost (hedged).
- Pins: 届く sense 2, 薄い sense 2, 無理 sense 5, ひく (catch a cold), 切る (hang up); 柄 read がら.
- validate warnings kept: 三千八百円, 千百円 (the slip option's amounts, merged readings).
- Probe: where_q 33 answers incl. 7 wrong ones; 33/33 as intended.

## Claude review (2026-12-24)

Read in full; no changes. Set `review: ai-checked`.
