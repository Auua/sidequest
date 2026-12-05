# AI cross-check: day4-ticket-split

prompt: content/REVIEWING.md · input: review/day4-ticket-split.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

## Gemini run 2026-12-05 (gemini-3.8-flash)

| # | node | problem | suggested fix |
| --- | --- | --- | --- |
| 1 | ticket | The closing parenthesis '）' was left in the reading string ('れびゅーの③）') while the opening parenthesis and other punctuation marks were stripped. | ちけっと#215ぱすわーどさいせっていめーるそうしんのぶぶんをべつのかんすうにぶんかつたんとう{player}みつもりみっか✔いまのうごきをかくにんするてすとをついかめーるそうしんのぶぶんをべつのかんすうにわけるよびだしもとのふぁいるをしゅうせいきそんのてすとをしゅうせいへんすうめいのしゅうせいれびゅーの③ |
| 2 | report (3 etiquette) | 報連相 is misread as ほうれんしょう instead of ほうれんそう (hou-ren-sou). | みつもりよりさぎょうがふえそうなときにだいじょうぶですとだけいうとあとでおくれたときにまわりがこまってしまうことがありますにっぽんのしょくばではほうれんそうほうこくれんらくそうだんがたいせつだとよくいわれますしんぱいなことははやめにつたえてそうだんするほうがあんしんしてもらえることがおおいです |
| 3 | ask_pr | In response to 「で、プルリクはいつ出す？」, the accept list requires full verbs ('出します', 'にします'), rejecting standard concise replies like 'テストが通ってから(です)'. | Add 'テストが通ってから', 'テストが通ってからです', 'テストが全部通ってから', and 'テストが全部通ってからです' to the accept list. |

## Decisions

Decided by the implementer (Claude).

### Gemini run 2026-12-05 (gemini-3.8-flash)
(An earlier run the same day returned unparseable JSON and recorded nothing; per the controller's ruling it was retried once.)
- **#1 (ticket, ③） in the reading): not applied.** The 読み column is the export's tokenized reading, never shown to the player; furigana only go on kanji. The same ③ token warns in day2-code-review and is justified in the YAML comment.
- **#2 (報連相 read ほうれんしょう): applied.** Pinned `報連相: ほうれんそう` under `readings:`; also pinned `日本: にほん` (the same etiquette note read にっぽん).
- **#3 (ask_pr, short replies): applied.** Added テストが（全部）通ってから and テストが（全部）通ってからです to `accept`; both are natural answers to いつ出す？ and still use the drilled てから.

