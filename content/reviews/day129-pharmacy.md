# Review: day129-pharmacy

prompt: content/REVIEWING.md · input: review/day129-pharmacy.md

No Gemini in Build 19: the controller does the language review and records it with its decisions below.

## Author notes

- All lines authored (pharmacy counter talk; Tatoeba has nothing on ヒノキ that fits). 薬剤師 接客敬語 (どうされましたか, ご用意します, 覚えていらっしゃいますか, 前にも飲まれている); the player polite.
- Review only (ruling 7): g-yasui-nikui (pharm_same, n_sleepy: 眠くなりにくい), g-ta-hou-ga-ii (n_alcohol: 控えたほうが安心), g-wake-dewa-nai (ask_slip: 早く効くわけではない), g-naide-kudasai (pharm_tip: こすらないでください).
- Canon kept: day 128 (agent C: at the health check she was told to get eye drops before it gets worse → she buys the drops too), day 68 (the non-drowsy tablets 千五百八十円 + drops 七百八十円 = 二千三百六十円, 一回一錠 一日二回 朝・夜; don't rub), day 85 (drops on 二月二十二日), the day-129 news (杉 over, ヒノキ until early May); she doesn't wear contact lenses (day 85), so no lens advice. Not repeated from days 68/85: queue, sneeze, mask shelf, bag.
- Medical content hedged, at over-the-counter level: cedar → ヒノキ cross-reaction (と言われています), alcohol with antihistamines (眠気, 効き目が強く出る; なるべく控えた方が安心), keep the dose.
- Etiquette: asking to double the dose on the important day (note: keep to the set amount; ask the pharmacist instead). ask_again offers the other two.
- Typed: pharm_hi (request × symptom grids), pills_q (none left; the scene says she finished them end of March), dose_q (一日二回、朝と夜 shown in the お薬手帳 document). Probe with the real JMdict: 71 inputs, 58 natural answers accepted (incl. 目薬 requests) (digits 1日2回, kana, fillers, けど／が endings, contractions 残ってません, 飲んじゃいました), 13 rejected as intended (はい, こんばんは, 風邪薬をください, 頭が痛いんです, まだあります, 少しあります, 目薬はあります, 一日三回, 一日一回, 朝だけ, 食後, 覚えています).
- Pins: ヒノキ 1568030 (檜), 杉 1373520, 反応 1480210/2, 控える 1279060/1, 効き目 1591070/1, 寄る 1219680/3 (stop by), 守る 1327120/2 (abide by), お大事に 1002390. Readings: いつも通り いつもどおり (merged; JMdict entry), お大事に, 残り少ない (merged), dates and prices.
- Validate warnings kept: 六時半, 二月五日, 二月二十二日, 二錠, 二千三百六十円 (merged readings), V (hint note), せる (お待たせ).

## Claude review (2026-12-25)

Read in full; no changes. Set `review: ai-checked`.
