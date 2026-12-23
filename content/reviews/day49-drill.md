# Review: day49-drill

prompt: content/REVIEWING.md · input: review/day49-drill.md

No Gemini in Build 7 (Anna): the controller does the language review and records it with its decisions below.

## Author notes

Written by the implementer (Claude, agent G), 2026-12-23. All lines `source: authored`; the grammar notes' examples are Tatoeba sentences (g-basho-desu: 1537785, 201722, 10901769; g-made-madeni: 119344, 80765, 81366). Readings read line by line in the export; popup senses checked in the `(teach)` rows with the real JMdict.

- Scene: Sun 17 Jan, 中央公園 朝 (away `park`), all profiles (C D T). The town's disaster drill (the day-49 news: starts at 九時; a practice 119 call). 山口さん (downstairs, day8-earthquake) comes too. Ruling 7: 119 is fire and ambulance, 110 police; the 非常持ち出し袋 she completed after day 8.
- 119番 is read いちいちきゅうばん, as the day-49 news reads it (controller note); 110番 ひゃくとおばん (the usual reading).
- Grammar: new g-basho-desu (vault "N1はN2（場所）です (sijainti)"): reception (体験はテントの前です; トイレは入口の横です), shelter_ok, walk, and the typed shelter_ask answer (中央小学校です／避難所は中央小学校です). New g-made-madeni (vault "V辞書形まで・までに (verbilause aikarajana)"): ext2 (天井に届くまでに消す／消防車が来るまで待つ: both in one line, the contrast), bag_check (助けが来るまで三日), home (お昼になるまでに帰れそう). The existing g-made-ni (N（時間）までに) is the noun note; this one is the verb-clause point, so a new note. Review: g-te-oku, g-te-yokatta, g-naide-kudasai.
- Etiquette slip (quiz): 110 for a fire → quiz_wrong (a line, then rejoins; there is no third option to loop over). Option `en` is just the number.
- Branch (R15): police_q — 警察です／警察に電話します is a correct answer to "which number?" in spirit; it branches to police_named, which gives the number.
- Pins: 抜く 1478190 s1, 握る 1152720 s1, 届く 1457200 s1, 的 1437270 (まと; the lookup gave the suffix てき), 非常食 gloss (not in JMdict). Merged readings: 避難所, 消火器, 救急車, 非常食, 非常持ち出し袋, times, 三日分, 一本 いっぽん. The timetable uses （日曜日） because （日） read ひ.
- Probes (real JMdict, /tmp/sidequest-day49-drill, not committed): 121 probes over the three inputs (40 call_fire, 41 police_q, 40 shelter_ask), wrong ones included. First run 91/121; added 〜なんです, キッチン, a second sentence after 火事です, 〜に連絡します／通報します, 警察 alone, 〜にあります, 〜の体育館です, 〜ですって／だって. Final 118/121; the three misses are engine limits: kanji 百十番 against the digit accept, the reading いちいちぜろばん, and 110です without 番.
- Length: 22 nodes; 25 teach words (trimmed from 34).

## Decisions

(controller's language review)

## Claude review (2026-12-23)

Read in full; no changes. Matches the day-49 news (中央公園, 九時, the 119 practice call). The 110 slip as a line (one option left) is fine. Set `review: ai-checked`.
