# Review: day26-bug

prompt: content/REVIEWING.md · input: review/day26-bug.md

No Gemini in Build 4 (Anna, 2026-12-23): the controller does the language review and records it with its decisions below.

## Author notes

Written by the implementer (Claude, agent E), 2026-12-23. All lines `source: authored`; grammar-note examples are Tatoeba verbatim (162907, 98731, 149660, 117952). 読み lines in the export read line by line; popup senses checked in the `(teach)` rows with the real JMdict.

- Scene: Fri 25 Dec, office 昼. A display bug (JST shown +9h again, orders after 21:00 dated the next day), found through a customer's mail; data intact. Reads day 15 lightly (鈴木さん fears another 障害; 部長 adds a test to the 手順書 "like last time"). The fix waits for the new year, so day 29 inherits nothing.
- Grammar: g-te-ita (new, vault "Vていた (oli tekemassa, tila menneessa)"): both uses, in progress (待っていた, テストをしていた時に) and state already in place (日付が二十五日になっていました, 先月から、もうずれていた); typed target since_q. g-no-ni-youto (new, vault "Vのに (kayttotarkoitus, kulutus)"): purpose (変換するのに使う, 確かめるのに便利) and cost (テストするのに時間がかかる); typed target tool_q. Concessive のに kept out of the quest. The vault ids validate with VAULT_DIR.
- Branches (R15): tool_q — noun＋に (時間の変換に使います), ために, or a plain description (時間を変換するツールです) → tool_plain, which restates with のに. since_q — present tense or "same" (先月もずれています／同じです) → since_plain, which models もうずれていたんだね.
- Pins: 問い合わせ 1598590, 設定 s2, 表示 1489610 s2 "display", 足す s1, 変換 1510950, 年明け 1469220 (としあけ), お知らせ 1002420, 起きる s3, ずれる authored gloss (JMdict's sense starts "to slide, to slip off"), 障害 gloss as in day15-incident. Readings: 後 rewritten as あと (was read ご), 一回 いっかい, 九時半／九時間／六時半, 一行 いちぎょう, いつも通り merged.
- Etiquette slip (decide): fixing the bug quietly without telling 部長; hedged note (報告・相談, no release right before a long holiday).
- Probes (real JMdict, /tmp/sidequest-day26-bug, not committed): 86 probes (tool_q 42, since_q 44), f-m and m-f identical, 86/86 as intended after one round (added bare cores ずれていました etc., 十一月も同じ／十一月もです). Deliberate misses: はい, ツールです, 便利です, 時間を変換するのに (no verb), 先月, 今月から…／昨日から… (against the document), ずれていません.
- Length: 27 nodes; 22 teach words.

## Decisions

(controller's language review)

## Controller language review (Claude, 2026-12-23; no Gemini)

Read every line, option, accept grid, variant and hint; checked flags and canon.

**Decisions:** The bug's arithmetic did not hold: adding nine hours to Japan time moves every order after 15:00, not 21:00, to the next day, yet the tables showed 20:50 and 18:05 orders on the same day. Now: rule 「午後三時よりあとの注文」, rows 1021 14:50 and 0785 10:05, and the reason nobody noticed is that the date is only one day off and few customers check their order history (hints and canon updated). Applied. Vていた and V辞書形のに are drilled well.
