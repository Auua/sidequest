# Review: day37-goals

## Author notes

Written by the implementer (Claude, Opus, agent C), 2026-12-23. No Gemini in Build 6; the controller adds the language review.

- Sources: all lines authored. Grammar-note examples (g-koto-ni-suru): tatoeba:8537289, 8582184, 84359, 87870.
- Scene: Tue 5 Jan, 昼, office meeting room: the one-on-one announced on day 36. 部長 quotes her day-20 年賀状 一言 (今年は、もっとお役に立てるように頑張ります). Work goal (choice, flag `work_goal`): tests (test automation; the December outage came from missing checks) | speed (search screen 三秒 → 一秒, day 22) | mentoring (鈴木さん). 特にありません is the slip → goal_again with the three goals. decide: それを今年の目標にすることにしよう, and 鈴木さん does a small task alone from this week (sets up day40-kohai-solo; "this week" fits Fri 8 Jan). 部長's own: 朝会 in 十五分 (ことにした; a nod to the long 朝会 of day 19) → reaction (choice, both fine; one has ようにします as a review of day 3's ようにする, in an option, so not taught). Private goal (typed ことにしました target; the shown decision is in the input's own text so the player knows what to say; 〜ようと思っています／つもりです／と決めました／毎週行きます branch to private_plain, which echoes ことにしたんだね). 部長's habit (ことにしている; one stop early for ten years) → her habit (choice, both fine, each echoed with ことにしている／ないことにしている). Close: 鈴木さん's turn next; the gym tonight (day37-gym).
- Readings: 一人 ひとり, 一杯 いっぱい, 行っ (いっ, base 行く: 今夜行ってみる was read おこなって), merged 具体的, 自動化, 指導係 (authored gloss: no JMdict headword). Pins: 番 2022640 s2, 表示 1489610 s2, 降りる 1589500 s2.
- Probe (real JMdict, /tmp/sidequest-day37-goals, f-m): 52/52 as intended after one round (added 〜ことにしたんです and 週一回). Rejected on purpose: はい, いいえ, 特にありません, ジム, ジムに行きました, ジムが好きです, ダイエットです, 毎週ジムに行かないことにしました, ジムに行ってください, ジムに行くことになりました (someone else decided), わかりません.
- validate warnings kept: 一月五日 (merged date), 十五分 (duration, read じゅうごふん), せる in 終わらせる, 指導係 (merged, gloss).
- Length: 21 nodes; 18 teach words in the quest, 14–15 per path (one goal line each).

## Claude review (2026-12-23)

Read in full; no changes. Set `review: ai-checked`.
