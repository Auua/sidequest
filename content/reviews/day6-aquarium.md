# AI cross-check: day6-aquarium

prompt: content/REVIEWING.md · input: review/day6-aquarium.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

## Gemini run 2026-12-05 (gemini-3.8-flash)

| # | node | problem | suggested fix |
| --- | --- | --- | --- |
| 1 | aq_tank | In the reading for 「人の間を通って」, 間 is transcribed as 「ひとのま」, but here it means "between (people)" and must be read 「あいだ」. | Update 読み from 「ひとのまをとおって」 to 「ひとのあいだをとおって」. |
| 2 | zoo_ticket_ok | In 「ご覧になる方は」, 方 refers honorifically to people/visitors ("those who wish to see") and must be read 「かた」, not 「ほう」. | Update 読み from 「ごらんになるほうは」 to 「ごらんになるかたは」. |

## Decisions

- 2026-12-05 #1 (aq_tank, 人の間 read ひとのま): applied; `間: あいだ` added to `readings:` (間 occurs only here).
- 2026-12-05 #2 (zoo_ticket_ok, ご覧になる方 read ほう): applied; `方: かた` added to `readings:`. The only other
  standalone 方 (a hint, 木の上の方に) was reworded to 木の上へ上がっています so the pin cannot misread it.
- Author's own pass from the export before the Gemini run (not from Gemini): 柵 さく (read しがらみ), 何名様 なんめいさま,
  ２人／二人 ふたり (typed answers would not have matched kana ふたり), 最後尾 pinned to JMdict 2134380 (kuromoji splits
  it), 貼り紙 pinned to "notice, poster", 遠慮 pinned to "refraining". Native-editor pass: aq_arrive now says ハルトが
  先輩にもらったチケット (her own 先輩 would be 田中先輩); aq_tank 人の間を通って for 人をよけて; zoo_panda ハルトが背伸び
  (she is not stretching up).
