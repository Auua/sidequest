# Review: day132-wedding

prompt: content/REVIEWING.md · input: review/day132-wedding.md

No Gemini in Build 19: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles, away `wedding-hall` 昼 (ruling 10; C T). The chapel at 十一時, the 披露宴 at 十二時, 拓也さん, the message, 美咲ちゃん afterwards. 26 nodes, 25 teach words.
- Target g-gatai (new note content/grammar/g-gatai.yaml, vault "Vます-vartalo＋がたい (vaikea tehda, henkisesti)") on lines every profile sees: `enter` (言葉では表しがたいほどきれいだった), `shinjigatai` (信じがたい; male variant only swaps 私→僕), `diary` (tatoeba:11254026 verbatim: 忘れがたい一日となりました。). Review g-tokubetsu-kenjougo on `shikai` (代表いたしまして, 頂戴いたします).
- Ruling 10's 「信じがたい — the little cousin is married」 conflicts with canon days 119/120 (美咲ちゃん is the older one: お姉さんのような人, いつも私の手を引いて), so 信じがたい is about the cousin who led her by the hand becoming someone's wife.
- The message uses only canon lines (days 119, 120, 126) and offers the not-tracked alternatives as choices, so it fits whichever wording day 130 settled; please check against day130-message-card when merging.
- Etiquette: speech_mid option 3 is the old draft sentence with 離れて (day 120) → mid_slip → mid_again (two rephrasings, no 忌み言葉; the test checks the options for 離れ／別れ／切れ／終わ／また).
- Typed `open_q`: her first line, names in either order, 美咲さん, with 本日は, and the bare ご結婚おめでとうございます. Casual おめでとう, the names alone and 末永くお幸せに are rejected (the scene pins the planned line). Probe (real JMdict): 41 answers, 0 mismatches.
- Sources: authored except `diary` (tatoeba:11254026). Grammar note examples: tatoeba 178373, 11254026, 210781.
- Pins: 今度 1289370/2, 表す 1263490/3, 交換 1271750, 代表 1412170/1; merged 一人一人, 花嫁姿, お色直し.

## Claude review (2026-12-25)

- `close`: the diary line (tatoeba:11254026, kept unchanged) stood alone; `close` now says she wrote one line in her planner in the car home.
Set `review: ai-checked`.
- Controller (week19): reception-desk `sign` also hands in the day-130 メッセージカード (en fixed to her own address); wedding `speech_end` adds 拓也さんへの一言 and 簡単ではございますが to match the day-130 draft.
