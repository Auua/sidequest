# AI cross-check: day7-mama-line

prompt: content/REVIEWING.md · input: review/day7-mama-line.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

## Gemini run 2026-12-05 (gemini-3.8-flash)

| # | node | problem | suggested fix |
| --- | --- | --- | --- |
| 1 | ask_day (accept, branch 4) | Natural and common answers such as まだ決まってないよ, 決まってない, and 決まってないよ are missing from the accepted core entries when answering that return plans are not yet decided. | Add まだ決まってないよ, 決まってない, and 決まってないよ to the core set of accepted answers for branch 4. |

## Decisions

- 2026-12-05 #1 (ask_day undecided branch: まだ決まってないよ, 決まってない, 決まってないよ missing): applied. Also added まだ決めてないよ. The test checks うーん、決まってないよ.
- Self-review (native re-read before the run): ask_cold opened with よかった。 and cold_ok did too, so ask_cold now reads 「そう。急に寒くなったけど、元気？ 風邪ひいてない？」 (also drills 元気？ from the brief). The 起きてるよ。 prefix was dropped from ask_cold (母 no longer asks まだ起きてる？). Cards checked in the export: all 19 teach words show the scene's sense; readings for ２８日–３１日, 大晦日, 初耳, （笑） and LINE are pinned.
- Opus language review, round 1 (no new Gemini run): the ticket question is now neutral, 「…新幹線、切符ちゃんと取れてる？」, so it no longer clashes with day 3's already_booked path. The yes-answers gained 取れてる(よ), ちゃんと／もう取れてるよ, 取れた(よ) and 大丈夫(だよ). ticket_31 is now 「年末年始の新幹線って、すごく混むでしょ。切符ちゃんと取れてる？」 (teach 年末年始 instead of 大晦日). g-futsuu-gimon now says nouns and な-adjectives drop だ, and that a destination's に／へ often drops (東京行く？). Variants added: ask_dinner さっき／食べたー; ask_cold ううん、 and 風邪もひいてない(よ) forms; ask_day にする／ことにしたよ／予定／つもり for every day; goodnight おやすみ、お母さん / お母さん、おやすみ. goodnight is now 「じゃあ、お母さんもう寝るね。暖かくしてね。おやすみ。」, undecided is now 「そっか、まだなんだ。決まったらすぐ教えてね。…」, and the 天気予報 note was reworded.
