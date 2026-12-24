# Review: day70-sato-temiyage

prompt: content/REVIEWING.md · input: review/day70-sato-temiyage.md

No Gemini in Build 10 (Anna): the controller does the language review and records it with its decisions below.

## Author notes

- All quest lines are authored. New note g-kashira (examples tatoeba:80460 明日は雨かしら, 99152 彼は来るかしら, plus 何がいいかしら authored).
- Ruling 6, all profiles: f-m for his parents (next Saturday); other profiles for the visit to the client (大川商事, Wed 24 Feb; new canon: 部長 asked her to choose the gift). Profile wording is in `variants` (`when: { player: female, partner: male }`) on explain, sato_react, sato_kashira, sweet, sato_keep, sato_bye. In f-m 佐藤さん learns here that she has someone (canon never said 佐藤さん knew).
- Grammar: かしら in sato_kashira (何がいいかしら／甘いものはお好きかしら), sato_keep (いいんじゃないかしら), sato_options (何がいいかしら). Ruling 8: ちゃいけない in sato_rules (持っていっちゃいけない) and sato_paper (渡しちゃいけない); それ in sato_react (それは大事ね), sato_rules (それなら), pick_* (それ、いいわね).
- Etiquette: handing the gift over still in the shop's paper bag (hedged: rain, chilled goods). The slip's en does not say it is wrong.
- Flag `temiyage` = wagashi (デパートの和菓子屋さんのどら焼き) | fruit (果物屋さんのゼリー) | local (駅前のパン屋さんの焼き菓子); every path sets one. All three keep (fits 佐藤さん's 日持ち advice) and suit both an office and a home.
- No typed node (the plan's row is C). Pins: 渡す sense 3 (hand over), さっぱり sense 7 (light food), 難しい sense 4 (難しい顔, glum); merged readings どら焼き, 取引先, 気を遣う, 一回 いっかい.
- No probe needed (no input node).

## Claude review (2026-12-24)

Read in full; no changes. Set `review: ai-checked`.
- Merge fix: new line node `choco` after `thanks`: she hands 佐藤さん the truffles made on day 69 (生チョコ keep ~3 days).
