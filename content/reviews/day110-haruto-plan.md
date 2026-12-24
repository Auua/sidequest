# Review: day110-haruto-plan

prompt: content/REVIEWING.md · input: review/day110-haruto-plan.md

No Gemini in Build 16: the controller does the language review and records it with its decisions below.

## Author notes

- f-m only, home 夜, LINE (ruling 6; P). ハルト confirms tomorrow: 九時 at いつもの改札, the 九時十二分 各駅停車 straight to 月見町 (ruling 7); the forecast says sunny all day → 晴れるんじゃないかな; そば in 月見町 before going home (sets up day111-dinner). Their 花見: next weekend (27 Mar) or the first weekend of April; on both paths ハルト says 来週末だと、まだ咲いてないんじゃない？ (開花 about 24 Mar, 満開 about 1 Apr) and they settle on 三日か四日, which day by the bloom and the weather. ハルト makes the お弁当 as promised (day 105); she brings dessert or they make it together (not tracked). He remembers the team 花見 (Fri 2 Apr, spot from 三時, day 109): 二日続けて花見だな. 19 nodes, 16 teach words.
- Grammar: g-n-ja-nai (note created in day110-farewell-others; ruling 6): h_weather, h_mada, h_same.
- No typed nodes (LINE, as day100-haruto-line).
- Etiquette: ask option 3 「いつでもいいよ。ハルトに任せる。」 → ask_again (two dates).
- Sources: all authored.
- Pins: 改札 1200840/2 (ticket gate), 任せる 1467150/1, 咲き具合 (gloss, as day 100). Readings: 九時十二分の (merged, ふん), 乗り換え のりかえ (noun), 三日, 四日, 二日, 二十四日, 場所取り.
- Open points: the meeting time (九時, 改札) is my choice; day111-day-trip (agent F) must match it. 七時半 reads ななじはん (kuromoji); fine.

## Claude review (2026-12-24)

- `h_weather`: 「一日晴れだって。…晴れるんじゃないかな」 repeated itself; now the guess is about the cold morning in 月見町 (寒いんじゃないかな).
- `h_team`: 「二日続けて花見」 only fits 3 Apr; now 「金曜も週末も花見か。いいな」 (teach 続ける dropped).
Set `review: ai-checked`.
