# Review: day51-eyes

prompt: content/REVIEWING.md · input: review/day51-eyes.md

No Gemini in Build 8 (Anna): the controller does the language review and records it with its decisions below.

## Author notes

Written by the implementer (Claude, agent C), 2026-12-23. All lines `source: authored`; the new grammar note's examples are Tatoeba sentences (g-te-shouganai: 171663, 10588658, 171388). Readings read line by line in the export; popup senses checked in the `(teach)` rows with the real JMdict.

- Scene: Tue 19 Jan, 五時半, 駅前のクリニック (away `clinic`), all profiles (D B T; story ruling 5). **A short break, not leaving on time:** she asked 部長 to let her slip out for an hour (一時間だけ抜けさせてもらった) and is back at the office at 六時半 (so day51-kohai-overwork can follow at 九時). New canon: Tuesday evening (五時〜七時) is the clinic's 眼科 day; the eye doctor is `ganka` (no gender in the text). She doesn't wear contact lenses.
- Symptoms and diagnosis: itchy, dry eyes since last week, worse after Monday's overtime; dry eye and eye strain (ドライアイ, 眼精疲労) from long screen hours (fewer blinks) and the dry winter air (the day-51 news theme). Advice: every twenty minutes look at something far away for about twenty seconds (a building outside the window), don't rub, a humidifier (hers from day 11; or a small one for her desk, not tracked); eye drops four times a day, one drop in each eye; back in a week if no better. Drops from the pharmacy next door (day 45's).
- Slot order on day 51: this quest (夕方) first, then day51-kohai-overwork (夜) — chronological, not the plan table's task order.
- Grammar: new g-te-shouganai — arrive (目がかゆくてしょうがない), doc_plain (かゆくてしかたがない), diag (かゆくてしょうがないのは), sleep_reply (眠くてしかたがない); doc_sleep's first option says 眠くてしかたがない; typed in doc_how. Review: g-sasete-moraemasen-ka (arrive: 抜けさせてもらって), g-nakucha-nakya (close: 忘れないようにしなきゃ).
- D: the 眼科 問診票 (①症状 ②いつから ③コンタクトレンズ ④画面を見る時間). B: point, body-front, either eye (both itch). T: reception, form_hours, doc_how.
- Etiquette slip (bye): お大事に said back to the receptionist → bye_again with the two thank-yous. Option `en` is the plain translation ("Take care.").
- Branches (R15): doc_how — a plain description (目がかゆいです, 目が乾きます) → doc_plain (the doctor echoes it with しかたがない).
- form_hours accepts any realistic 八〜十五時間 (with 約／だいたい, ぐらい／くらい／です／以上); the scene doesn't pin the number.
- Teach words trimmed from 30 to 21: 診察券, 問診票, 記入, 待合室, 診察室, 症状 are carried over from days 11 and 45 and not re-taught; 隣, ごと, 閉じる dropped.
- Pins: 抜ける 1478200 s4 (to leave, e.g. a meeting), さす 1609820 s1 (注す／点す: drops), 約 1538100 s1 (without it the card had no meaning: day1-cards check), ひく 引く s6 (風邪をひく; popup-scan flagged 轢く), お大事に 1002390 (merged reading; the set phrase), ひどい 1602060 s3 (very bad), まばたき 瞬き 1580190 s1 (the lookup gave the verb 瞬く). Merged readings: date and clock times, 二十分, 二十秒, 一日四回, 一滴, ①–④, clinic words.
- validate warnings kept: 一月十九日, 五時半, 六時半, 二十分, 二十秒, 一日四回 (merged dates, times and amounts), ①–④ (form numbering, as day 45), させる／せる (causative), お受け取り (honorific form).
- Probes (real JMdict, /tmp/sidequest-day51-eyes, not committed): 84 probes (20 reception, 21 form_hours, 35 doc_how + 8 digit checks), wrong ones included. First run 75/76: 11時間 (digits) is not credited against 十一時間 (10時間, 12–15時間 are) — an engine gap; worked around by listing the 11 forms in digits too. Final 84/84.
- Length: 23 nodes; 21 teach words.

## Decisions

(controller's language review)

## Claude review (2026-12-23)

Read in full; no changes. Set `review: ai-checked`.
Checked: the 加湿器 is the one she ordered on day 13 (her cold). Slot order eyes (夕方) before kohai (夜) accepted.
