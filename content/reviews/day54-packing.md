# Review: day54-packing

prompt: content/REVIEWING.md · input: review/day54-packing.md

No Gemini in Build 8 (Anna): the controller does the language review and records it with its decisions below.

## Author notes

Written by the implementer (Claude, agent E), 2026-12-23. All lines `source: authored`; the new grammar notes' examples are Tatoeba sentences (g-gimonshi-mo-nai: 187660, 5093, 12287118; g-goro: 79088, 159630, 1015631). Readings read line by line in the export (both profile sections); popup senses checked in the `(teach)` rows with the real JMdict.

- Scene: Fri 22 Jan, home 夜, all profiles (D). Packing for tomorrow's one-night trip (ruling 2). The confirmation mail from 旅館「やまゆり」 (booked by phone yesterday, day53-ryokan-call) as a document, written fresh: Sat 23 Jan one night, dinner and breakfast, お一人様 (f-m お二人様); check-in 十五時から, check-out 十時まで; dinner 十八時半ごろ (the time can be changed at check-in, so day55-ryokan's 十八時／十九時 choice still fits); 送迎バス from 雪野駅前 at 十四時半 and 十五時半 (about 二十分); キャンセル料 前日 50%, 当日 100%; please reply with the arrival time; phone if late. Then a LINE asks what time check-in is: 母 (other profiles) or ハルト (f-m: 了解。じゃあ、明日、駅に八時な。寝坊すんなよ, the brief's line). She replies to the ryokan (2:30 bus → about three), saves the ryokan's number, packs (list document), checks, locks up, sets the alarm for 六時半, bed about 十時. Ruling 2 f-m variants: open, mail, line_in, ask_q, ask_reply, close (everything else reads the same alone or with ハルト; late_again avoids 私たち).
- Grammar: new g-gimonshi-mo-nai (vault "疑問詞＋も＋ない (ei mitaan, ei kukaan)"): towel (どこにも書いていない), check_plain, lock (何も残っていない, 誰もいない); typed check_q (何も忘れていない). Also linked in day54-milestone (何もありませんでした, 何もしていない). New g-goro (vault "N（aika）ごろ (noin, aikoihin)"): mail (十八時半ごろ), bus, reply_ni, reply_doc, close (十時ごろ寝よう); typed reply_q (三時ごろ着く予定です). Review: g-to-kaite-aru (late_choice; typed ask_q 三時からって書いてある).
- Etiquette slip (late_choice): deciding not to phone if late because dinner isn't until 六時半 (hedged: ryokans plan the bus and dinner around arrivals; the mail asks for a call). late_again offers the two remaining options. The option `en` is literal.
- Branches (R15): reply_q — the same reply without ごろ (三時に着きます) → reply_ni, where she changes it to ごろ because the bus may be late in the snow, then rejoins; check_q — a correct answer without 何も (忘れ物はない, 大丈夫, 全部ある, 全部入っている) → check_plain, which models 何も忘れていない. ask_q accepts the bare 三時から too (a natural short reply; the hint steers to って書いてある). reply_q is a mail to the ryokan: plain 三時ごろ着く is in no list (register; probed as rejected); 三時半／四時 is not the 2:30 bus the bus line settled.
- Pins and readings: キャンセル料 merged (2403260), 充電器 merged; お一人様／お二人様 (一人 ひとり, 二人 ふたり), LINE らいん, the merged times and dates (十五時, 十八時半, 十四時半, 二時半, 六時半, 一月二十三日, 二十分, 五十パーセント, 一泊二日, 一日分). Kept warnings: the merged times/dates/percentages (not taught), お送り, names.
- Probes (real JMdict, /tmp/sidequest-day54-packing, not committed): 101 probes (33 ask_q, 33 reply_q, 35 check_q), wrong ones included, f-m and m-m. First run 91/101 (書いてる／書いてありました／だってさ／うん、三時から; 到着予定です, くらいに着く予定です, ごろには, a trailing よろしくお願いします; 忘れ物ない); all added; final 101/101.
- Continuity notes for day 55 (agent F): she will be at the town station at 八時 (f-m: meeting ハルト); she plans the 二時半 shuttle bus from 雪野駅, arriving at the ryokan about 三時, so the morning train arrives well before; the hours between are not fixed here. The mail says dinner 十八時半ごろ, changeable at check-in. She packed a small towel, gloves and a knit hat; no ski wear (rental is day 56's call).
- Length: 21 nodes; 22 teach words (f-m 24 with 寝坊 and 待ち合わせ).

## Decisions

(controller's language review)

## Claude review (2026-12-23)

Read in full; no changes. Booking details (十五時, 十八時半ごろ, 十時, buses 十四時半／十五時半, cancellation 50%／100%) are canon for days 53 and 55. Set `review: ai-checked`.
