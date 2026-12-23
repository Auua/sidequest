# Review: day53-sato-slip

prompt: content/REVIEWING.md · input: review/day53-sato-slip.md

No Gemini in Build 8 (Anna): the controller does the language review and records it with its decisions below.

## Author notes

Written by the implementer (Claude, agent D), 2026-12-23. All lines `source: authored`; the grammar notes' examples are Tatoeba sentences (g-nai-uchi-ni: 1071235, 158554, 82554; g-ni-wo-yaru: 84625, 162034, 126247). Readings read line by line in the export; popup senses checked in the `(teach)` rows with the real JMdict.

- Scene: Thu 21 Jan, home 朝 (七時四十五分), all profiles (C T). Ruling 4: 佐藤さん slips on the frozen path in front of グリーンハイツ and lands on her right wrist (matches the day-53 news: falls on icy roads, many wrists); she refuses an ambulance (119 review); the player helps her home (lift, 3F, next door), cools the wrist with an ice pack, and is asked to feed the goldfish and water the balcony flowers. Per the controller's note, only **Thu and Fri mornings**: 佐藤さん's daughter (娘, new, unnamed) comes on Saturday, so nothing is needed while the player is away on the trip. 佐藤さん goes to 駅前のクリニック by taxi that morning. Flag `sato_helped` = true on every path.
- Grammar: new g-nai-uchi-ni (wrist 腫れないうちに, cool_plain, request 忘れないうちに, sato_late 電車に遅れないうちに; typed cool_q) and g-ni-wo-yaru (request 金魚にえさをやって／花にも水をやって, yaru_ageru, sato_amount やりすぎる; typed yaru_q). Brief examples: 暗くならないうちに didn't fit a morning before work (it is dark by the time she is home), so 遅れないうちに／忘れないうちに carry the extra uses. Review: 119 (q119, wrong_110), g-dake-da (sato_pain ついちゃっただけ).
- Etiquette slip (reply): 遅刻しそうですけど to someone who is apologising; hedged; reply_again offers the two kind replies; sato +1 only on a kind first reply.
- Branches (R15): q119 — 110番／警察 → wrong_110 (her own correction from the drill), rejoins; 病院に行きましょうか is accepted (sato_no answers any fuss). cool_q — the same advice without ないうちに (早く冷やしましょう, 腫れる前に…) → cool_plain (佐藤さん models it). yaru_q — あげる → yaru_ageru (both fine; she uses やる). Casual 呼ぼうか to an older neighbour is in no list.
- Pins: すべる s2 (to slip), つるつる s2 (slippery), 貸す s1 (lend: 肩を貸す), 寄る s3 (drop by), 汚れる 1179005 (よごれる), ふた 1204540 (lid), えさ 1173340, 包む 1584060 (つつむ), 骨 1288550 (ほね). Readings: 一歩 いっぽ, 二日 ふつか, 何て なんて, 念のため (merged), 119番／110番 as in day49-drill.
- Probes (real JMdict, /tmp/sidequest-day53-sato-slip, not committed): 120 probes (40 per input), wrong ones included. First run 114/120 (救急車、呼びますか, 冷やしといたほうが, 腫れる前に, 〜んですよね; 呼ぼうか reclassified as a miss); final 120/120.
- Length: 23 nodes; 21 teach words.
- Also in this commit: day52-demo `readings: 何て: なんて` (after_choice was read なにて).

## Decisions

(controller's language review)

## Claude review (2026-12-23)

Read in full; no changes. Set `review: ai-checked`.
