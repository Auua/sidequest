# Review: day126-laundry

prompt: content/REVIEWING.md · input: review/day126-laundry.md

No Gemini in Build 18: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles, station `away: coin-laundry` 朝 (ruling 10; D T). The down coat from the 駅前クリーニング (document: the slip, ready 4/4); every machine busy after the storm; 藤井さん (no washing machine yet) and the change machine. 24 nodes, 21 teach words.
- Target g-anmari-kara on every path (owner あんまり風が強かったから; man あんまり風がうるさかったから; fujii_dryer あんまり混んでいるから). New note content/grammar/g-anmari-kara.yaml. The ruling's 「あんまり雨が続いたから」 was changed: the week before was mostly fine (rain on 27 Mar and the storm on 3 Apr), so the owner blames yesterday's wind.
- Etiquette: turn option 3 (taking the free machine before the people waiting) → turn_slip (店の人) → turn_again. Day 104's slip was about touching someone's washing, so this one is about waiting your turn.
- Typed bill_q: 入り口に両替機があります and the like (polite and plain) → fujii_dryer; offering to lend coins branches to fujii_decline. Probe: 44 answers, 0 mismatches (all-kana いりぐちにりょうがえき… is rejected: kana nouns, per AUTHORING).
- New price fact: dryer only 十分百円. Pins: 去る, 回る 1604300/1, 番 2022640/2, 約, 戦う 1596960/3, ふわふわ 1113060/2.

## Claude review (2026-12-25)

Read in full; no changes. Set `review: ai-checked`.
