# AI cross-check: day4-konbini-oden

prompt: content/REVIEWING.md · input: review/day4-konbini-oden.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

## Gemini run 2026-12-05 (gemini-3.8-flash)

| # | node | problem | suggested fix |
| --- | --- | --- | --- |
| 1 | sign | The reading contains Arabic numerals (120, 100, 150) instead of kana, which prevents proper furigana generation. | おでんだいこんひゃくにじゅうえんたまごひゃくえんちくわひゃくえんこんにゃくひゃくえんぎゅうすじひゃくごじゅうえんからしはおもうしつけください |
| 2 | pay (1) | The reading has "いc" for IC instead of kana "あいしー". | こうつうけいあいしーかーどをたっちする |
| 3 | pay (3) | The English translation is truncated at "(Put a 1" due to an unquoted comma in YAML. | (Put a 1,000-yen bill in the tray) |

## Decisions

Decided by the implementer (Claude).

### Gemini run 2026-12-05 (gemini-3.8-flash)
- **#1 (sign, digits in the reading): not applied.** The 読み column is the export's tokenized reading, never shown to the player; furigana only go on kanji, and the prices stay as digits on the sign, as on the day3-ramen ticket machine. The "not in dictionary" warnings for 120／100／150 are justified in the YAML comment.
- **#2 (pay, IC read いc): not applied.** Same reason: IC is Latin script, gets no furigana and is not a teach word; the reading only appears in the export.
- **#3 (pay option 3, English cut at the comma): applied.** A real bug: in the YAML flow mapping the comma in "1,000-yen" ended the value. The `en` is now quoted ("(Put a 1,000-yen note in the cash tray)") and the test checks it.
