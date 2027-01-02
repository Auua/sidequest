# Review: day57-souvenirs-office

prompt: content/REVIEWING.md · input: review/day57-souvenirs-office.md

No Gemini in Build 9 (Anna): the controller does the language review and records it with its decisions below.

## Author notes

Written by the implementer (Claude, agent C), 2026-12-24. All lines `source: authored`; the new grammar note's examples are Tatoeba sentences (g-ta-bakari: 157004, 162324, 7930647). Readings read line by line in the export; popup senses checked in the `(teach)` rows with the real JMdict.

- Scene: Mon 25 Jan, office 朝 (八時五十分), all profiles (C). Ruling 1: the 温泉まんじゅう from 雪野 (day 56; box size not tracked, never named). 田中先輩 asks when she got back (昨日帰ってきたばかり), then teases: leaving at 定時 on Friday was for the trip (day 50), 誰と行ったの？ f-m variant adds その顔は、もしかして……？ and she deflects (内緒です／ご想像におまかせします); other profiles answer 一人旅 plainly. 田中先輩's diet since New Year (day 36) gives 温泉まんじゅうは別. 鈴木さん tries one (あんこ not too sweet: day 56 canon). 部長: スキーはよくするの？ → 初めてでした (day 56: first time ever) → 始めたばかりなら足が痛いだろう; he calls the January 振り返り for after lunch (leads into day57-retro).
- Grammar: new g-ta-bakari (vault "Vたばかりです (juuri askettain)"): open (帰ってきたばかりで), when_bakari (帰ってきたばかりなのに), when_plain, soft (昨日買ったばかりだから), bucho_bakari (始めたばかりなら); typed when_q. The note contrasts たところ and てばかりいる (day57-retro's target).
- Branches (R15): when_q — a plain time (昨日です／昨日の夜です／日曜日の夜に帰ってきました) is right and branches to when_plain, where 田中先輩 says 帰ってきたばかりなんだ. 帰ってきたところです is in no list (たところ does not fit last night; noted in the grammar note). ski_q has one direction (canon: first time; よくします／二回目 rejected); いえ、全然しません is accepted as true.
- Etiquette slip (deflect): 田中さんには関係ないじゃないですか to a friendly senior's teasing can sound cold (hedged); deflect_again offers the two others (per profile).
- Pins: まんじゅう 1574480, 別 s3 (exception), 皮 s3 (wrapping), 空 から (1245280), 無理 s5, ばたばた s4 (busily), 振り返り authored gloss (JMdict has only the verb). Readings: 何て なんて, 行っ いっ (base 行く: 誰と行ったの read 行う otherwise), 一口 ひとくち, お一つ, 一泊, スキー場, names. Kept warnings: 八時五十分, 振り返り.
- Probes (real JMdict, /tmp/sidequest-w9c, not committed): 65 probes on when_q (40) and ski_q (25), wrong ones included. First run 57/65 (ばっかり, 帰って来た, 実は…, bare 昨日／昨日の夜, 初めて／初めてだったんです／全然しません missed); added; final 65/65.
- Length: 27 nodes (1 end); 18 teach words on all paths together (f-m 17 on one path; other profiles うらやましい instead of 内緒).

## Decisions

(controller's language review)

## Claude review (2026-12-24)

Read in full; no changes. Set `review: ai-checked`.
