# Review: day160-haruto-cooks

prompt: content/REVIEWING.md · input: review/day160-haruto-cooks.md

No Gemini in Build 23: the controller does the language review and records it with its decisions below.

## Author notes

- f-m only, home 夜 (ruling 7; C). ハルト cooks at her flat with his birthday present. 29 nodes (each path about 22), 25 teach words in all, about 20 on any one path.
- `haruto_gift`: knife → g_knife/g_knife2 … c_knife; apron → g_apron/g_apron2 … c_apron; bento_box or **unset → g_box/g_box2 … c_box**. The plan's ruling 7 says "unset → knife", but days 125 and 133 use the bento box as the fallback (day 125 even sets the flag to bento_box), so this keeps that; easy to swap (the two branch nodes `gift`/`close`) if the controller prefers the ruling.
- Dish chosen: ハンバーグ and 豆腐とわかめの味噌汁; his mother's tip (dent in the middle). Back-reference: 母's 唐揚げ (day 147/153).
- No target (f-m only, ruling 9). Review: g-te-oku (h_tip へこませておくと), g-ga-suru (fry).
- Etiquette: help option 3 (ちょっと貸して。私がやったほうが早いよ) → slip → again (two apologies). Partner +1 on both taste options.
- No typed input (C). ハルト does not use お前 (canon voice); he calls her parents お母さん.
- Pins: こねる 1567410/1, しみる 1391120/2 (sting), ふくらむ 1519990, のぞく 1470840/6 (stick out), 得意 1454510/1.
- validate warnings kept: ハルト, 六時半, じゃー (じゃーん), せる (causative), 勝てる.
- Sources: all authored.

## Claude review (2026-12-25)

The unset `haruto_gift` fallback (bento box) matches days 125 and 133; day156-haruto-after is changed to match. Read in full; no changes. Set `review: ai-checked`.
