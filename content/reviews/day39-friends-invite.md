# Review: day39-friends-invite

## Author notes

Written by the implementer (Claude, Opus), 2026-12-23. No Gemini in Build 6; the controller adds the language review.

- Sources: all lines authored (LINE chat).
- Scene (f-m, ruling 3): Thu 7 Jan night, LINE with ハルト. She put the leftover 七草 in miso soup (the clerk's tip, day38-nanakusa). He saw 七草がゆ on the morning news and asks why it is eaten (typed 伝聞 target: 一年間病気をしないそうだ…, what the clerk told her; ため／らしい／って answers branch to h_echo, where he says it back with そうだ). Then 大輔 (university friend, 旅行会社, loud but kind) wants to meet her (会いたいって言ってる), and 彩 (大輔's girlfriend) too (会いたいそうだ). Etiquette slip: calling them 大輔と彩 before ever meeting. 彩 is a 看護師, calm and kind; 大輔によると she has long wanted to meet her. Saturday 七時 at まるや (typed; a "can't" branches to h_only_sat: 大輔 is free only on Saturday, 彩 isn't on night shift, and she moves her plans). まるや (typed; 知らない branches to h_maruya_where: her 忘年会 and toast, day 19). A message for the two (choice), goodnight, the calendar note 七時 まるや.
- Ruling 5: 伝聞そうです is also taught for all profiles in day39-requirements (same day).
- Choices: ハルト calls them 大輔／彩 (his friends); she uses さん. Sat 9 Jan is "this Saturday" (今週の土曜). The 七草 talk opens the chat so the hearsay drill rests on something she was really told.
- Pins: 彼女 1483150 s2 (girlfriend), でかい 1008370, 落ち着く 1589220 s1, スタンプ s2. Readings: 看護師 merged (kuromoji split it), 夜勤, 二人 ふたり, 大輔, 彩, 土曜, 七時 しちじ.
- Probe (real JMdict, /tmp/sidequest-day39-friends-invite, f-m): 99/99 after one round (added 空いている。 prefix, 行ったことある without が). Rejected on purpose: うん, 作ったよ (no reason), わからない, おいしいから, 病気をしそうだよ (the appearance そう) (nanakusa_q); はい, うん, まるや, 七時 (free_q); うん, はい, 居酒屋, 駅前 (maruya_q). A bare うん is in no list on purpose (each YAML note says why).
- validate warnings kept: ハルト, 彩 (names), LINE (らいん), 過ごせる (potential).
- Length: 23 nodes; 8 teach words on the main path, 10 in all; partner +1 for a polite first reply.

## Claude review (2026-12-23)

Read in full; no changes. Set `review: ai-checked`.
