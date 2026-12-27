# Review: day227-tourists

prompt: content/REVIEWING.md · input: review/day227-tourists.md

No Gemini in Build 33: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; town station 夕方 六時, Wed 14 July (ruling 4; rain, ruling 1; news 227: more foreign tourists this summer). 23 nodes. No variants: the player is polite, 私 only in polite speech.
- Tourists (new country, not Sweden or Australia again): a mother and her teenage daughter from バンクーバー, カナダ; the mother (`tourist`) learned Japanese alone with an app and a textbook, careful です／ます with English words (fireworks, River side); the daughter speaks only English (「サンキュー！」 in narration). Three weeks in Japan, hotel near 中央駅; they want to come back on the 24th.
- The poster follows news 224 (七月二十四日（土）夜七時半から約一時間, 約八千発, 河川敷, roads closed to cars 五時〜十時, come by train or bus) and adds the walk: 東口から歩いて約十分 (new canon; it also fits the 東口 meeting place fixed on day 230). 観光案内所 shut (closes at 五時, canon 191).
- Platforms: 中央駅方面 (上り) is 二番線 (canon day6 「２番線　中央駅方面」); through the gates, the stairs on the left (canon 191: 一番線 is up the stairs on the right).
- Slip: c_help option 3 (「ちょっと貸してください。地図に入れますから」, taking her phone) → slip_help (she pulls it back) → c_help_again (two options). Etiquette hedged: phones hold private things; ask first or show on your own phone or a map. New vs day 62 and 191 (rapid casual directions).
- Targets (all-profile nodes, no variants; checked by the test):
  - g-doko-desuka: tourist_ask (花火の会場は、どこですか), tourist_read (会場への出口は、どちらですか), tourist_hotel (中央駅の電車は、どこですか).
  - g-basho-desu: p_venue (会場は、河川敷です), p_east (東口は、あちらです), p_platform (中央駅方面は、二番線です).
  - g-okuni-wa-dochira: okuni_line (the player asks お国はどちらですか), tourist_shusshin (the tourist asks the player ご出身は、どちらですか from her textbook — the note's related form for someone from Japan). New vs day62 and day191, where only the player asked.
- Typed q_exit (real dictionary, 48 probes × 2 profiles, 0 mismatches): 東口／ひがしぐち with です, からです, から出てください, を出てください, が（いちばん）近いです, から歩いて十分（ぐらい）です, 10分, 徒歩十分, 東の出口, 東側の出口, 駅の東口, 出口は／会場は prefixes, 〜って読みます／と読みます, fillers and final よ／だよ — accepted. 北口, 南口, 西口, 中央口, 改札, 河川敷, 二番線, 東です, 東口じゃないです, はい, わかりません — rejected.
- Pins: 上り 1352510/2; glosses for 観光案内所, 河川敷. Merged readings 河川敷 かせんじき, 東口, 二番線, 案内板, 八千発, 七月二十四日, 二人 ふたり.
- Sources: authored.

## Claude review (2026-12-27)

Read in full. No changes. 東口 and about 十分 to the 河川敷, 二番線 for 中央駅 (canon 191 has 一番線 on the right) are new station canon. Set `review: ai-checked`.
