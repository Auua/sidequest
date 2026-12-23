# Review: day59-dentist

prompt: content/REVIEWING.md · input: review/day59-dentist.md

No Gemini in Build 9 (Anna): the controller does the language review and records it with its decisions below.

## Author notes

Written by the implementer (Claude, agent D), 2026-12-24. All quest lines `source: authored`; the new grammar notes' examples are Tatoeba sentences (g-ga-new-info: 150973, 1141923, 164551; g-naide: 157125, 105117, 169642). Readings read line by line in the export; popup senses checked in the `(teach)` rows with the real JMdict.

- Scene: Wed 27 Jan, 四時半, 駅前の歯医者 (away `dentist`, all profiles; B T; story ruling 3). On the trip a cold tea at the ski slope (day 56) made a back tooth on her right sting; she phoned on Mon 25 Jan and booked a 検診. She left the office at 四時 and goes back afterwards (day59-kohai-thanks, 夜). Not the day-51 "抜けさせてもらう" wording again: the quest just says she left at four.
- Finding: one small, shallow cavity in the lowest back tooth on the right (右下の一番奥の歯); treated today, white filling; no food for thirty minutes; chew on the left today; soft toothbrush. Next visit: Wed 10 Feb, 四時半 (歯石, cleaning). Paid 三千二百円 (a plausible first-visit-plus-filling figure with insurance).
- Grammar: new g-ga-new-info (doc_where question どの歯がしみますか → typed 右の奥の歯がしみます; doc_echo; find 虫歯が一本あります) and new g-naide for the vault's "instead of" note (masui_q 麻酔をしないで治療する, habit 歯を磨かないで寝てしまう, advice 右側でかまないで、左側でかんで／強くこすらないで、やわらかい歯ブラシで, confirm_plain; typed in confirm). The existing g-te-naide (manner) note stays separate; g-naide's text says both readings. Review: g-naide-kudasai (after).
- B: point, body-front, mouth or face (the body map has no teeth). T: reception, doc_where, confirm.
- Etiquette slip (entrance): walking in with shoes on where there is a shoe shelf and slippers → entrance_again with the two remaining options. Hedged (not every clinic).
- Branches (R15): doc_where — a short 右の奥の歯です → doc_echo; confirm — a plain 左でかむんですね／右でかまないようにします → confirm_plain.
- かむ is written in kana (噛 is not jōyō) and pinned to 噛む s2 "to chew", so typed 噛む matches.
- Pins: しみる 1391120 s2 (to sting), かむ 1209240 s2, 奥 1179320 s1, 詰め物 1659660 s3 (dental filling), 固まる 1266550 s1, 削る authored gloss (JMdict sense 1 is woodwork). Readings: 間 あいだ (寝ている間; kuromoji reads ま), 履き替え merged with base 履き替える.
- validate warnings kept: the merged date, clock times, amounts (一月二十七日, 四時半, 十五分, 二週間後, 三千二百円, 二月十日), ①–④ (form numbering, as days 45 and 51), チクッ (onomatopoeia).
- Teach words trimmed from 35 to 24 (a path sees about 21): carried-over 保険証, 問診票 not re-taught; 並ぶ, 倒れる, 鏡, 浅い, 菌, 右側, こする, スリッパ, クリーニング dropped.
- Probes (real JMdict, /tmp/sidequest-day59-dentist, not committed): 64 probes (19 reception, 23 doc_where, 22 confirm), wrong ones included (前歯／左の奥歯, 右の奥の歯はしみます, 右でかむんですね, the reversed instruction, 何も食べないでください). 64/64 as intended on the first run.
- Length: 27 nodes.

## Decisions

(controller's language review)

## Claude review (2026-12-24)

Read in full; no changes. Set `review: ai-checked`.
