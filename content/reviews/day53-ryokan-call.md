# Review: day53-ryokan-call

prompt: content/REVIEWING.md · input: review/day53-ryokan-call.md

No Gemini in Build 8 (Anna): the controller does the language review and records it with its decisions below.

## Author notes

Written by the implementer (Claude, agent D), 2026-12-23. All lines `source: authored`; the grammar note's examples are Tatoeba sentences (g-wa-arimasen-ka: 83976, 145955, 193313). Readings read line by line in the export for f-m and the solo profiles; popup senses checked in the `(teach)` rows with the real JMdict.

- Scene: Thu 21 Jan, home 夜 (八時), all profiles, by phone with the 旅館の人 (`ryokan-staff`). Ruling 2: f-m books for two (she promised ハルト in day52-trip-plan), the other profiles for one (open: 一人で雪野温泉に行くことにした). Weekends are nearly full (controller's news note): the website says 残りわずか and she gets the last room (ちょうど一部屋だけ). Booking details per the controller's note for day54-packing: check-in from 三時 (十五時), check-out 十時, dinner from about 六時半, a free 送迎バス from 雪野駅 every hour at half past (she takes the 二時半; her 特急 arrives a little after two), cancellation 前日半額／当日全額 (none if heavy snow stops the trains: just phone), confirmation by email.
- New canon I chose (please check against day 54/55): the station name 雪野駅; prices 一泊二食 お一人様 一万六千五百円 (two people, 三万三千円) / 一万九千八百円 for one guest; the train arriving 二時過ぎ.
- Grammar: new g-wa-arimasen-ka (typed arimasen_q 二十三日に、空いている部屋はありませんか; linked on staff_guests and staff_bus_ok, the staff's politer 何かご質問はございませんか). Ruling 6: g-tte for all profiles (typed bus_q 駅からの送迎バスって、ありますか; close 「やまゆり」って、山に咲く百合の名前らしい). Review: g-baai-wa (staff_plan solo お一人でご利用の場合は, snow_q, staff_cancel), g-o-suru (staff_bus_ok お待ちしております, staff_end お送りいたします; also ご用意いたします), g-koto-ni-suru (open, solo profiles). The note g-tte says って also turns up inside です／ます sentences in speech (added for this use).
- Etiquette slip (intro): a casual 二十三日、空いてる？ to an inn she's never called; hedged; intro_again offers the two polite openings.
- Typed answers: ありますか／は-forms／たら are correct and accepted in the main lists (the hints steer to the targets); no other direction exists, so no branches. arimasen_q needs a date (staff asked for it).
- Pins: 付き s1 (including). Readings: お一人様／お一人／一人／お二人, 何時 なんじ (was いつ), 三十分 さんじゅっぷん, 百合 ゆり (was ひゃくごう), 雪野駅, the prices and clock times merged.
- Probes (real JMdict, /tmp/sidequest-day53-ryokan-call, not committed): 120 probes (40 per input), run for f-f and f-m. First run 109/120 (今週の土曜日、, それから、駅からの…, 送迎バスはございますか, 〜場合、 without は, 行けなかった場合, general キャンセル料 questions); all added; final 120/120 on both profiles.
- Length: 22 nodes; 17 teach words.

## Decisions

(controller's language review)

## Claude review (2026-12-23)

- `bus_choice`: she reaches 雪野駅 before noon (day55-train: 十時四十分), has lunch and a walk, then the 二時半 bus; canon follows.
Set `review: ai-checked`.
