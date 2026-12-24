# Review: day111-day-trip

prompt: content/REVIEWING.md · input: review/day111-day-trip.md

No Gemini in Build 16: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles, station `away: train-local` 朝 (ruling 7; D T). f-m travels with ハルト (variants on open, crowd, which_q, kaisoku_no, direct, bag_ok, seats, lady_hi, yota, soba_plan); other profiles alone. No meeting time is named (day110-haruto-plan fixes it in parallel); only いつもの改札. 25 nodes, 22 teach words (晩飯 f-m only).
- The timetable follows ruling 7 (one direct 各駅停車, 九時十二分発, 着 十時十五分) and adds two 快速 with a change at the fictional さくら台 that arrive later (十時二十分, 十時五十分), so the typed question has a reason. News 111's "extra trains" is echoed in day111-dinner (臨時の電車), not on the morning board.
- Grammar: g-tsuide-ni (new; vault "～ついでに (samalla kun)", checked by validate with VAULT_DIR): lady_soba お墓参りのついでに (N の), mama_line 月見町に行くついでに (辞書形), soba_plan お寺に行ったついでに (た形). All three forms appear in every profile.
- Typed node and probe (real JMdict, script in .superpowers/…/scratch-f/, not committed): which_q 44 answers. Accepted: 九時十二分(の各駅停車／の電車／発／のやつ), 9時12分の各駅停車, 各駅停車, 普通, 月見町行き, 直通の各駅停車, いちばん早く着くの／一番早いの, each with に乗る／にする／にしよう／がいい／で行こう, and reasons (乗り換えがないから、…). Branch kaisoku_no: 快速, 九時二分(の快速), 九時三十五分の快速, さくら台行き. Misses: 九時, 十時, 十時十五分, 九時十五分, 特急, 鈍行, はい, わからない, 十二分の (じゅうぶん ambiguity).
- Etiquette: bag option 3 (keeping the リュック on in a crowded car) → bag_slip → bag_again. Different from day 76's slip (a bag on the empty seat).
- Sources: lady_higan 「暑さ寒さも彼岸まで。」 is tatoeba:147441 verbatim (the おばあさん says the proverb); the rest authored. The grammar note uses tatoeba:900042, 179074, 121505 verbatim.
- Pins: 下り 1184370/1 (down-train), 快速 1200080/2 (rapid train), 通う 1432850/2; gloss for すげえ. Readings: 月見町 つきみちょう (my choice; the news is written in parallel), 月見寺 つきみでら, さくら台, 月見町着 ちゃく (merged, else 着 read ぎ), the clock times (merged), 陽太くん, LINE.
- New canon: see docs/canon.md "Day 111 day trip" (the timetable, the おばあさん and her そば屋, 母's お守り errand).

## Claude review (2026-12-24)

Read in full; no changes (月見町 stays つきみちょう; the day-111 news reading was aligned to it). Set `review: ai-checked`.
