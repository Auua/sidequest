# AI cross-check: day14-clothes

prompt: content/REVIEWING.md · input: review/day14-clothes.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

## Gemini run 2026-12-12 (gemini-3.8-flash)

| # | node | problem | suggested fix |
| --- | --- | --- | --- |
| 1 | fit_room (2) | The English translation is truncated mid-sentence and missing a closing parenthesis: "(Put my bag down on the floor". | (Put my bag down on the floor and take off my shoes before entering) |
| 2 | shoes | The English translation translates 「お客様」 as "ma'am", but the player character is male in profiles m-f and m-m. | Oh, excuse me — could you take your shoes off here, please? |
| 3 | a_arrive | In profiles f-f and m-f, the player's partner is Yui (ユイ), but the line, reading, hints.ja, and English hardcode Haruto (ハルト). | Branch for profiles f-f and m-f to use 「ユイ」 (reading ゆい, English "Yui") in the text, reading, and hints.ja. |
| 4 | a_morning | In profiles f-f and m-f, the partner is Yui, but the line uses masculine speech (「やっと来れたな」「見てないんだろ？」) and hints.ja hardcodes Haruto. | Branch for profiles f-f and m-f with natural phrasing for Yui: 「やっと来れたね、水族館。朝はゆっくり寝れた？ 駅伝は見てないんでしょ？」 (en: "We finally made it to the aquarium. Did you get to sleep in this morning? You didn't watch the ekiden, right?") and update hints.ja to refer to ユイ. |
| 5 | a_tickets | In profiles f-f and m-f, the partner is Yui, but the line uses masculine speech (「マジか、大変だったな」) and hints.ja hardcodes Haruto. | Branch for profiles f-f and m-f with natural phrasing for Yui: 「マジで？ 大変だったね。でも、直ってよかった。はい、これ、会社の人にもらった招待券。入口の横の窓口で引き換えるんだって。」 and update hints.ja to refer to ユイ. |
| 6 | a_home | In profiles f-f and m-f, the partner is Yui, but the line uses masculine speech (「そうだな」「また来ようぜ」; note even says 「〜ようぜ」＝男の人のくだけたさそい方) and hints.ja hardcodes Haruto. | Branch for profiles f-f and m-f with natural phrasing for Yui: 「そうだね。病み上がりだし、明日から仕事だし、今日はこのへんにしとこう。また来ようね。次はペンギンも見よう。」 and update hints.ja/note to refer to ユイ. |

## Decisions

- 2026-12-12 #1: applied. The inline option's `en` had unquoted commas, so YAML cut it; it is quoted now and reads "(Put my bag down on the floor, take off my shoes, then step in)".
- 2026-12-12 #2: applied. "ma'am" dropped (the clothes path runs on every profile): "Oh, excuse me — could you take your shoes off here, please?"
- 2026-12-12 #3–#6: not applied. The aquarium nodes are reached only through the `day14_aquarium` flag, which day13-recovered sets on f-m alone (that quest is `profiles: [f-m]`), so on f-f / m-f the partner lines are compiled but never shown. Same approach as day13-recovered's flag and day14-water-heater's aquarium lines; noted in the quest header. If the aquarium date is later written for other profiles, these lines need partner variants.
