# Review: day68-tanaka-tips

prompt: content/REVIEWING.md · input: review/day68-tanaka-tips.md

No Gemini in Build 10 (Anna): the controller does the language review and records it with its decisions below.

## Author notes

Written by the implementer (Claude, agent E), 2026-12-24. All quest lines `source: authored`. Readings read line by line in the export; popup senses checked in the `(teach)` rows.
- Scene: Fri 5 Feb, 夜, the ramen shop with 田中先輩 after a little overtime (all profiles, f-m variants; C; ruling 6). She saw the mask; the non-drowsy medicine → いいじゃない！ 田中先輩 (still dieting; 金曜日だから) goes to her boyfriend's family home again on Sunday 7 Feb (second visit; first last year). f-m: the player asks seriously → 田中先輩 guesses (雪野温泉の時から怪しいと思ってた) → she admits (date not fixed yet; flag tanaka_knows = yes; 田中先輩 won't tell anyone at work) or says it's someday (no). Other profiles: tips for someday. Tips: arrive on time or a few minutes after, not early (kill time near the station); 手土産は大事よね, think about what they like (what to bring is left to day 70); offer to carry dishes / say it's delicious. Her story: she took a cake and his mother had baked one too; his quiet father said また来なさい.
- Grammar: new g-ja-nai-ka (t_ii いいじゃない！, t_good それ、いいじゃない！, t_close 大丈夫じゃない？ — base and f-m). New g-yo-ne (t_sneeze つらいよね, t_tips1 緊張するよね, t_temiyage 手土産は大事よね). Review g-to-ii-tara-ii (t_time, t_temiyage, t_close f-m, close others). All targets on the all-profile path (ruling 8). Note examples Tatoeba: g-ja-nai-ka 214730, 77199, 1987829; g-yo-ne 82439, 82351, 177450.
- Etiquette slip (quiz): arriving half an hour early to help → quiz_again. Hedged (many think exactly on time is best).
- f-m-only nodes t_guess, admit, t_guess_yes, t_guess_no are unreachable in other profiles (validator warning, justified).
- Pins: 誘う s1, 真剣 s1, つぶす s5 (kill time), 噛む s3 (fumble words), 無口, 怪しい s1, 焼く authored gloss (JMdict s1 is "to burn"). Readings: 行っ → いっ (base 行く; was おこなって), 一回 いっかい.
- No typed nodes (C), so no probes. 23 nodes, 17 teach words.

## Decisions

(controller's language review)

## Claude review (2026-12-24)

Read in full; no changes. Set `review: ai-checked`.
