# Review: day50-crunch

prompt: content/REVIEWING.md · input: review/day50-crunch.md

No Gemini in Build 8 (Anna): the controller does the language review and records it with its decisions below.

## Author notes

Written by the implementer (Claude, agent C), 2026-12-23. All lines `source: authored`; the new grammar notes' examples are Tatoeba sentences (g-sasete-moraemasen-ka: 211278, 3447236 + one authored; g-nakucha-nakya: 1114323, 3366770, 148589). Readings read line by line in the export; popup senses checked in the `(teach)` rows with the real JMdict.

- Scene: Mon 18 Jan, office 昼, all profiles. Story ruling 1: 森課長 phoned 部長 after lunch: a working demo of the booking screens on Wed 20 Jan (before their March new-product launch preparations), a week earlier than planned; 部長 agreed. The demo needs only booking up to the confirmation mail; the 納品 stays 二月二十六日. That morning 鈴木さん presented the test items 部長 asked for on day 47.
- Friday request: she asks 部長 to let her leave on time on Fri 22 Jan. f-m: the weekend plan with ハルト (place not decided yet, so day52-trip-plan can choose it); other profiles: going away for the weekend. To 部長 every profile says only 週末に予定があって (the `reason` options have no variant). 部長: fine once Wednesday's demo is over; in return, the first half of the week.
- Grammar: new g-sasete-moraemasen-ka (afternoon 帰らせてもらえないか, ask_plain 帰らせてほしい, tanaka_joke 帰らせてもらえませんか; typed in ask). New g-nakucha-nakya (tanaka_shock 残業しなくちゃ, suzuki_worry まとめなきゃ, team_calm, close; typed in team_q). No existing note covered either point (g-nakute-wa-naranai / g-nakereba-naranai are the full forms; g-te-moraemasen-ka is the non-causative request family).
- Etiquette slip (react): どうして断らなかったんですか to 部長 in front of the team → react_again with the two good options. Option `en` neutral ("Why didn't you say no?").
- Branches (R15): team_q — a reassuring 大丈夫です、間に合いますよ → team_calm (鈴木さん still says しなきゃいけない). ask — a permission question (帰ってもいいですか／帰りたいんですが) → ask_plain (部長 echoes 帰らせてほしい).
- team_q accepts are full forms (しなければいけません, しなくては, しないといけません…); the probe confirms なきゃ／なくちゃ input (with or without いけない／ね) matches them.
- ask: openers (週末に予定があって、 実は、 申し訳ないんですが、 一つお願いがあるんですが…) × the day (金曜日は／今週の金曜日は／金曜日だけは) as `prefix`, × time (定時で／定時に／六時に／早めに) × ending (the もらえ／いただけ family, also 上がらせて) as `core`. Answers without 金曜日 are rejected (部長 can't know the day); so are 金曜日は定時で帰ります (announcing) and 休ませてください (a day off).
- Pins: デモ 1084000 s2 (a demo, not a protest), 引き受ける 1601520 s1, 代わり 1590770 s3 (その代わり: in return). Merged readings: 気になる (teach word), dates, 今日中.
- validate warnings kept: 一月十八日, 二月二十六日 (merged dates, not taught), せる (the causative auxiliary in 帰らせて／来させる; no JMdict entry), ハルト.
- Probes (real JMdict, /tmp/sidequest-day50-crunch, not committed): 83 probes (41 team_q, 42 ask), wrong ones included; 83/83 as intended on the first run.
- Length: 25 nodes; 20 teach words.

## Decisions

(controller's language review)

## Claude review (2026-12-23)

Read in full; no changes. Set `review: ai-checked`.
