# Review: day48-grandma-video

## Author notes

Written by the implementer (Claude, Opus, agent F), 2026-12-23. No Gemini in Build 7; the controller adds the language review.

- Sources: all quest lines authored. Grammar-note examples (g-you-ni-mieru): tatoeba:100749, 90976, 175688, 102915.
- Scene: Sat 16 Jan, 夕方 at home (all profiles), folding laundry; おばあちゃん's first video call (母 taught her after day 31). Only her forehead on screen → tell (choice; laughing out loud is the slip → tell_again) → she fixes it (ビデオ通話もできるようになった) → praise_q (typed target 慣れているように見える; plain praise accepted) → her joke (画面だと若く見える) and 疲れているように見える → tired (choice, all fine: busy week, the day-42 finger, the day-45 back) → snow at the 実家 since last night: the garden, 雪をかぶった松の木が白いクマのように見える → garden_q (typed; anything natural about the view goes on) → 父 clears snow every morning (腰が痛い); she saw on TV it's snowing in the player's town too → 母 in the background (三十分も) → the spring visit (canon day 35) → spring_q (typed) → どうやって切ればいいの？ (day-31 echo) → hangup_q (typed: 赤いボタンを押せばいい) → close (慣れたように見えた; next time she'll call).
- Choices: ように見える is taught on three lines (疲れている／Nのように／慣れた) and is the hinted typed answer; 若く見える is shown as the い-adjective contrast (in the note). A teasing まだまだだね is in no list.
- Pins: 無理 1530970 s5, 映る 1173710 s1, かぶる 1484330 s2 ("to be covered with (snow)"), 押す 1180470 s2, ひく 1169250 s6 (風邪をひく). Readings: ビデオ通話, 洗濯物, 雪かき (merged), 三十分, 教わっ → 教わる.
- Probe (real JMdict, /tmp/sidequest-day48-grandma-video, f-m): 94/94 as intended after one round (added 大きなクマみたい, particle-less 赤いボタン押して). Rejected on purpose: はい, まだまだだね, 下手だね, ありがとう (praise_q); はい, うん, 暑いね, 犬みたい (garden_q); はい, うん, 来ないで, わかった (spring_q); はい, 青いボタンを押して, 電源を切って, 切って (hangup_q).
- validate warnings kept: せる (近づけすぎ／させて split by kuromoji).
- Length: 21 nodes (incl. end); 17 teach words, all on every path.

## Claude review (2026-12-23)

Read in full; no changes. Set `review: ai-checked`.
