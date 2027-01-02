# Review: day46-appraisal-sheet

prompt: content/REVIEWING.md · input: review/day46-appraisal-sheet.md

No Gemini in Build 7 (Anna): the controller does the language review and records it with its decisions below.

## Author notes

Written by the implementer (Claude, agent D), 2026-12-23. All lines `source: authored`; the grammar notes' examples are Tatoeba sentences (g-tokoro-desu: 154935, 90008, 157028; g-ba-yokatta: 193252, 188615, 80898; g-ba-noni: 124726, 85181, 80668).

- Scene: Thu 14 Jan, office 昼, all profiles (D T). The form is named 自己評価シート throughout (day47-appraisal calls it 昨日書いた自己評価シート). Ruling 3: reads `work_goal` (two branch nodes; unset → the tests wording, as day18 did with unset → release). 部長 is fair and warm (急がなくていいよ; he notices the 反省点).
- Grammar: new g-tokoro-desu (vault "Vところです (kolme vaihetta)"): all three stages in text (tanaka_reply これから書くところ, buchou_wait 書いているところ, buchou_thanks 読み終わったところ) and typed twice (tanaka_q ている; buchou_q た／辞書形, with まだ書いているところです branching to buchou_wait, R15). Ruling 6 for day46-make-up's f-m targets: g-ba-yokatta (vault "Vばよかった (olisi pitanyt)") in reflect_reply and typed in reflect_q; g-ba-noni (vault "～ば～のに (kunpa, harmittelu)") in tanaka_reply (相談すれば、楽だったのに) and busy (時間があれば、…書けるのに). `npm run validate` with VAULT_DIR set: 0 errors.
- Flags: reads `work_goal`; sets `sheet_good` = team | suzuki (for day 47 if it wants it).
- Etiquette slip (good): writing that she fixed the December outage alone (team work; she also caused it); hedged note; good_again offers the two others. Option en is literal and does not name the fault.
- Canon kept: the December incident (staging settings file, the 手順書 check item from day 17), the 大川商事 project, 田中先輩 female (私; her first-year mistake on day 17 is a different story, not contradicted).
- Pins/readings: 障害 authored gloss (as day15), 本番 s5, 楽 1207230, 振り返り authored gloss with a base override (the card showed the verb 振り返る before), 設定ファイル gloss, 指導係 gloss (as day37). Readings fixed from the export: 一回 いっかい, 一人 ひとり, 二人 ふたり, 何て なんて. 三十分 kept reading じゅうぶん in 三十分の振り返り whatever the override, so goal_mentor was reworded (二人で振り返りの時間を作る).
- Probes (real JMdict, /tmp/sidequest-day46-appraisal-sheet, not committed): 120 probes (40 per input incl. wrong ones); first run 119/120 (確認しとけばよかった: the engine does not expand しとけば → しておけば here, so the contracted forms are listed); final 120/120.
- Length: 21 nodes; 23 teach words.

## Decisions

(controller's language review)

## Claude review (2026-12-23)

Read in full; no changes. Set `review: ai-checked`.
Checked: the 反省点 (staging settings file) matches day 15 canon; ruling 6 met here (ばよかった, ばのに for all profiles).
