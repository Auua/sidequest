# AI cross-check: day13-cafe

prompt: content/REVIEWING.md · input: review/day13-cafe.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

## Gemini run 2026-12-12 (gemini-3.8-flash)

(no findings)

## Decisions

- 2026-12-12 run: Gemini returned no findings; nothing to decide.

### Edits before the Gemini run (author's own read)
- Readings fixed from the export: 二人 (ににん → ふたり), 一人 (いちにん → ひとり), 待っている間 (ま → あいだ), 日に当たって (にち → ひ), 来られる (きたられる → こられる, merged as in day5-bonenkai-signup); S／M／L read えす／えむ／える; the menu prices merged with 円 so each reads as one amount.
- Sense pins from the (teach) rows: アイス sense 4 ("cold; iced"), 平気 sense 2 ("all right; fine"), 会計 sense 2 ("bill, check", as in day1-konbini), 返却口 sense 2 ("tray return station", not the vending-machine coin slot), 寄る sense 3 (as in day6-train).
- 渡す dropped from the teach list: お渡しします is one kuromoji token, so 渡す is not a token of the text (R22); left untaught.
- paid_ic: first draft compared with the konbini's cash-only bill, but on day13-konbini-bills' cash path she never learns that, so the line now says only that card payment saves digging out coins.
- outside: the konbini quest (after its language-review fixes) already ends with 滑らないように、ゆっくり帰ろう; the cafe now ends with 月曜日からは、また仕事だ (day12-slack canon) instead of repeating it.
- Typed accepts probed with the real dictionary (scratchpad probe18b.mts, ~90 answers): every drink × ホット／アイス × S／M／L on the menu is orderable, as a drink alone, drink + temperature, drink + size, or a full order (size first too); アイスティー／ホットティー count as 紅茶; 温かいの／あったかいの／冷たいの for the temperature; 真ん中／一番小さい／一番大きい for the size. Intended rejects: はい at order／ask_temp／ask_size, a size or temperature alone at order, いいえ alone at ask_here. 普通のサイズで is rejected (the menu has no 普通 size).
