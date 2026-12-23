# Review: day63-sunday

prompt: content/REVIEWING.md · input: review/day63-sunday.md

No Gemini in Build 9 (Anna): the controller does the language review and records it with its decisions below.

## Author notes

- All lines are authored (a private evening; the 手帳 and 田中先輩's LINE are documents). Grammar examples are in the notes (g-no-you-da, g-to-kiita, both created in this build's day63 quests).
- Ruling 7 (no target f-m only): のよう appears for every profile in photos (白梅は、まるで雪のようだった) and photo2 (alone 姉妹のような親子; f-m 雪だるまのようだ); と聞いた in weather (天気予報で…寒くなると聞いた), heard (alone 二月の中ごろだと、佐藤さんから聞いた, set up by 佐藤さん's line in day63-ume; f-m 友だちのような人だと聞いた, with ことになる) and the typed reply_q (鈴木さんから、合格したと聞きました).
- Canon used, not set: 鈴木さん passed his first solo review and thanked her on Wed (ruling 4, day59-kohai-thanks); the present sent by 宅配便 on Thu to arrive on Tue 2 Feb (ruling 5); the 恵方巻 reserved at the konbini (day61-ehomaki); development in February, 納品 Fri 26 Feb (ruling 1). If day 59's quest words the review differently (e.g. not "一人で担当したレビュー"), tanaka's line needs the same wording.
- f-m does not read `parents_answer`: the heard line (会うことになるかもしれない) fits both yes and think.
- reply_q: と聞いた forms → tanaka_yes; a plain はい、聞きました／知っています → tanaka_plain, where 先輩 says 合格したと聞いて. いいえ is in no list (she heard it from him).
- The calendar writes weekdays as 月曜日… (the short （月） read つき in the tokenizer). Pins: いよいよ sense 2, おかげ sense 2, セット sense 2, 届く sense 2; merged 誕生日, 宅配便, 天気予報, the dates.
- Probe (real JMdict, /tmp/sidequest-day63/probe.mts): reply_q 31 answers, 31/31 as intended.

## Claude review (2026-12-24)

Read in full; no changes. Set `review: ai-checked`.
Checked: the gloves are her day-20 Christmas present (f-m). Sunday recap lines (鈴木さん told her Wed, the present sent Thu, the 恵方巻 reserved) to be matched against days 59–61 at merge.
- Merge fix: `tanaka` now says 鈴木さん's first solo code passed review first time (day59-kohai-thanks), not "the first review he handled".
