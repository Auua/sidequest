# Review: day69-ingredients

prompt: content/REVIEWING.md · input: review/day69-ingredients.md

No Gemini in Build 10 (Anna): the controller does the language review and records it with its decisions below.

## Author notes

- Sources: `valentine` is tatoeba:171399 verbatim (今年のバレンタインデーは日曜日に当たる。; 14 Feb 2027 is a Sunday). Everything else is authored (shop sign, clerk 接客敬語). g-ikutsu examples: tatoeba 137827, 5261, 5078.
- Day-69 news (coordinator): baking chocolate and 生クリーム short, some sold out by the afternoon, new stock every morning. Here the 製菓用 chocolate is gone in the morning, the black 板チョコ down to six, the clerk says new stock comes every morning, and 生クリーム is low.
- いくつ: card, ask_echo, ask_girl (plain, to the child) and the clerk's input text (いくつお入り用ですか); typed in ask_left. A 何枚／何個 question is correct Japanese and branches to ask_echo, where the clerk echoes いくつ残っているか.
- need: the recipe pins four (二百グラム ÷ 五十グラム), so other numbers are rejected; 四つ is accepted as an answer to いくつ (the note says so).
- Slip: buying all six "just in case" while a girl is waiting (etiquette note hedged: not a rule, shops sometimes set limits).
- Pins: 友チョコ 2534820, 板チョコ 1954440, ココアパウダー 2810440 (merged with hiragana readings, like レジ袋 elsewhere, so the card reading is hiragana); 当たる glossed "to fall on (a day of the week, a date)" (JMdict 1448810 has no such sense); 製菓用, お入り用, 生チョコトリュフ glossed; 棚 1416700.
- Probe (real JMdict, /tmp/sidequest-day69/probe.mts): ask_left 40 and need 40 answers, 79/80 as intended; the one miss is casual あといくつ残ってる？ to a clerk (left out on purpose: register).
- Open: the f-m line mentions the department-store chocolate of day 67 only as デパートのチョコもすてきだった; check against day67-chocolate at merge.

## Claude review (2026-12-24)

Read in full; no changes. Set `review: ai-checked`.
