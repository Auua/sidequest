# AI cross-check: day13-konbini-bills

prompt: content/REVIEWING.md · input: review/day13-konbini-bills.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

## Gemini run 2026-12-12 (gemini-3.8-flash)

| # | node | problem | suggested fix |
| --- | --- | --- | --- |
| 1 | pay (2) | The reading for 「交通系のICカードでもいいですか？」 has alphabet characters and is phonetically incorrect: 「こうつうけいのいcかーどでもいいですか」. | こうつうけいのあいしーかーどでもいいですか |

## Decisions

- 2026-12-12 #1 (pay (2): IC read いc): **applied.** Added `IC: あいしー` to `readings:`; the export now reads こうつうけいのあいしーかーどでもいいですか.

### Edits before the Gemini run (author's own read)
- Sense pins checked in the export's (teach) rows: 滑る sense 2 ("to slip; to skid"), 期限 sense 2 ("deadline"), 読み取る sense 3 ("to scan (bar code)"), 雪 1386500, 見かける (お見かけ, merged by readings: with base 見かける); 払込票 and 治りかけ have authored glosses (not in JMdict).
- Readings fixed: 道の端 (はじ → はし), 毎晩箱 (ばこ → はこ), 寝込んでいる間 (ま → あいだ).
- receipt: 五千円お預かりしましたので → 五千円お預かりします。20円のお返しと、こちらが受領証になります (the usual register order); doc: the barcode line rewritten as お持ちいただき、バーコードでお支払いください (one subject).
- Typed accepts probed with the real dictionary (scratchpad probe18a.mts, ~80 answers): only the intended rejects remain (bare はい／うん; これでお願いします at ask_pay, which names a way to pay, not the slip).
