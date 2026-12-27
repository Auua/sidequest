# Review: day218-platform

prompt: content/REVIEWING.md · input: review/day218-platform.md

No Gemini in Build 32: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; town station slot, 夕方, Mon 5 July, a little after 六時 (ruling 2; C T). 27 nodes, 40 teach words. News 218 (熱中症の救急搬送、増える) is only remembered ("the morning news said…"), not quoted.
- The player gets off the 下り at 一番線 (canon 191/195: the town station's 一番線 is 下り, 月見町方面). A man in his sixties (`男の人`, unnamed) sits pale and sweating on a 一番線 bench; dizziness; he hardly drank water all day. The player fetches the young 駅員 at the ticket-gate window; they take the man into the platform's air-conditioned 待合室 (water a little at a time, a wet towel on his neck). The announcement: a sick passenger helped at the next station, the 下り about 五分 late, the next 各駅停車 月見町行き 六時二十分ごろ到着する予定. He had meant to take it to his daughter's (to see his grandchild); he rests in the 駅事務室 and his daughter will fetch him by car.
- Bring-back targets, nodes with no variant, on every path:
  - **g-no-dewa-nai-ka**: n_think (この人も、熱中症なのではないか — the noun + な form), ekiin_guess (熱中症ではないでしょうか, the plan's line in the 駅員's keigo).
  - **g-yotei**: announce (六時二十分ごろ到着する予定です), man_plan (娘の家へ行く予定だったんです).
  - **g-niyotte**: left out (no natural place in platform speech; taught twice in day218-phase3).
- Slip: c_help option 3 (reaching for the red 非常停止ボタン) → woman_stop (a woman waiting: that is for someone on the tracks; it stops the trains; staff are at the gate) → c_help_again (two remaining).
- Typed q_where (the 駅員: 何番線でしょうか): grid {'', 上の} × 一番線 forms (13 cores incl. 1番線 digit forms, since 一番線 is a merged reading) plus 下りのホーム／下りの一番線 forms. Probe (real dictionary): 41 answers, 0 mismatches (一番線, いちばんせんです, 1番線, １番線です, 一番線のベンチに座ってます, 上の一番線のベンチです, くだりのホームです, 一番線ですよ accepted; 二番線, 2番線, 上りのホーム, 改札, はい, ベンチです, 一番です, ホームです, 待合室です, 一番線じゃないです rejected).
- Pins: ずつ 2006560/2, 駅事務室 (gloss), 対応 1409840/3; 駆け上がっ → 駆け上がる, 自動販売機 merged; 下り read くだり (the stairs use 降りる so the override never touches a verb).
- Sources: authored.

## Claude review (2026-12-27)

Read in full. No changes. The 駅員's 接客敬語 and the heatstroke first aid (cool room, water in small sips) are right; g-niyotte is taught in day218-phase3 instead. Set `review: ai-checked`.
