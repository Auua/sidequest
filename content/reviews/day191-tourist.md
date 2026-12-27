# Review: day191-tourist

prompt: content/REVIEWING.md · input: review/day191-tourist.md

No Gemini in Build 28: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; station 夕方 (ruling 3; C T). 26 nodes, 23 teach words; no variants (the player speaks polite; 私 only in polite speech).
- Choices for ruling 3: an Australian couple from メルボルン (`tourist` = the wife, careful です／ます, Japanese at high school; the husband only nods, no lines), not the day-62 Swedish woman. The 観光案内所 closes at 五時 (new). They want Saturday's 紫陽花まつり (news 191/195). Timetable as canon 111/189, plus the 九時四十二分 各駅停車's arrival 十時四十五分 (same 63 minutes; new). The husband dislikes changes → the 九時十二分 (typed). The player commutes 上り, so she asks the 駅員: 月見町方面 (下り) is **一番線** (agreed with agent F's day 195), up the stairs on the right; Saturday mornings crowded. 月見町駅 → 月見寺 ten minutes (canon 111). Hydrangeas flower around Christmas in Australia (seasons reversed). The player is going on Saturday too: maybe the same train (they need not reappear: F has another couple on that train).
- Slip: c_answer option 3 (rapid casual directions with 各停) → the tourist asks to slow down → c_answer_again (two slow polite answers). Note: やさしい日本語, hedged.
- Targets: g-doko-desuka on woman_ask (月見寺は、どこですか), ask_ekiin (the player to the 駅員: 月見町方面のホームは、どちらですか), woman_station (月見町の駅から、お寺はどちらですか: direction). g-okuni-wa-dochira on okuni_line (「お国はどちらですか」と聞くと) and woman_hotel (the hotel's どちらからいらっしゃいましたか — her learner's question whether it means the same). New situations vs day21 (supermarket shelves) and day62 (the Swedish visitor's textbook phrase: not repeated).
- Pins: 番線 1482330/1, 上り 1352510/2, 下り 1184370/1 (with `base: 下り`, since kuromoji takes it as 下りる), 観光案内所 (gloss). Readings: 日本 にほん, 二人 ふたり, 何時 なんじ (kuromoji いつ), 路線図／時刻表 (merged), times, place names.
- validate warnings kept: 月見寺 (place name, read つきみでら), 観光案内所 (gloss), 停る (各停 in the slip option), 9/12/42 (digit accepts), 会える (potential form).
- Sources: all authored.
- Probe (real JMdict, f-m): train_q 45 inputs: 九時十二分 (kana, 9時12分, ９時１２分, 9:12) alone or with です／の電車／の各駅停車／の各駅／の各停／の月見町行き／のです／発(の各駅停車)／がいいです／だと思います, 土曜日の／朝の prefixes, 各駅停車の九時十二分: accepted. Branch: 九時四十二分 (9時42分, 9:42, の各駅停車). Rejected: 九時二分(の快速), 九時三十五分, 快速, bare 各駅停車, 九時, 十時十五分, 九時十分, わかりません. 0 unexpected.

## Claude review (2026-12-27)

Read in full; 一番線 agrees with day 195; g-okuni-wa-dochira and g-doko-desuka natural. No changes. Set `review: ai-checked`.
