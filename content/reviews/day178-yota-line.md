# Review: day178-yota-line

prompt: content/REVIEWING.md · input: review/day178-yota-line.md

No Gemini in Build 26: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; home 夜 九時 (ruling 4; P: a video call on 健太さん's phone, dialogue presentation as in day168-call-yota). 20 nodes, 18 teach words; one variant (yota_hi: {player}くん for male players), which carries no target.
- Choices made for ruling 4: the five subjects are day one 国語・英語・数学, day two 理科・社会. His English teacher said the test asks for three sentences about the weather in your town, so he asks for words the textbook lacks: 「梅雨」 (rainy season), 「蒸し暑い」 (hot and humid; news 176: humid week), and 「がんばって」 (Good luck! / You can do it!) to say to himself in the morning. 健太さん: he quizzes him every night (canon 175), and the boy now knows more words than he does; he had never heard "humid" (ヒューミッド).
- The English words are in Latin letters inside 「」 (as he writes them). The export's 読み column turns them into nonsense kana (らいんyせあそん); the ruby layer only marks kanji, so the player never sees that reading. Controller: check this renders cleanly in play.
- Slip: c_more option 3 (よし、じゃあ、あと十個やろう！) at 九時半 the night before → 健太さん: let him get to bed → c_more_again (the two goodnights). Not day 168's lecturing slip. News 178 (study tips; sleep) supports it.
- Ending differs from day 168 (no typed cheer): she says "Good luck!" in English, he shouts "Thank you!" and waves.
- Targets: g-wa-go-de-nan on yota_q1 (「梅雨」は英語で何？), yota_q2 (「蒸し暑い」は英語で何て言うの？), yota_q3 (「がんばって」は、英語で何？); new situation vs day62 (a tourist asking about 改札). Review: g-to-iimasu on yota_q1_ok (英語では「rainy season」と言うんだね), g-hou-ga on kenta_quiz (こいつのほうが、もう俺より覚えてる). No variants on these nodes.
- Pins: けっこう 1254760/4, 定期テスト and 前の晩 (merged; authored glosses). validate warnings kept (header comment).
- Sources: all authored. No typed input, so no probe.

## Claude review (2026-12-27)

Read in full; 陽太くん's {player}ちゃん／くん agrees with canon; Latin-letter English words show without ruby (ruby is kanji-only). No changes. Set `review: ai-checked`.
