# Review: day55-ryokan

prompt: content/REVIEWING.md · input: review/day55-ryokan.md

No Gemini in Build 8 (Anna): the controller does the language review and records it with its decisions below.

## Author notes

Written by the implementer (Claude, agent F), 2026-12-23. All lines `source: authored` (no Tatoeba sentence fitted a ryokan check-in); the grammar-note examples are Tatoeba (g-nakutemo-kamawanai: 83344, 3388400, 120328; g-tate: 3052946, 1071236, 1880984, 12305379). Readings read line by line in the export; popup senses checked in the `(teach)` rows with the real JMdict.

- Scene: Sat 23 Jan, 夕方, no-walk slot `ryokan`. All profiles: alone on f-f, m-f, m-m; f-m with ハルト via variants (arrive, genkan お二人様, room, kashikiri お二人で, yukata_ok 似合うじゃん, rotenburo). The 女将さん speaks 接客敬語.
- Controller note (week-8 news): the 雪まつり preparations (a big snow castle being built in the square) in arrive; "busy weekend" not stated.
- Check-in time: aligned with day54-packing (controller note): the 送迎バス from 雪野駅 at 二時半, at the ryokan about 三時 (check-in from 十五時), after lunch and a walk following the 十時四十分 train. Station name 雪野駅 (day54), also in day55-train. Dinner: the booking's 十八時半 default; the 女将 offers 十八時／十九時 (brief) → flag `dinner_time` = 1800 | 1830 | 1900 (numbers), for day55-kaiseki.
- Grammar: new g-nakutemo-kamawanai (vault "～なくてもかまいません (ei tarvitse, ei haittaa)"): towel_ans (お持ちにならなくてもかまいません), kashikiri (予約はしなくてもかまいません), futon (ご自分で敷かなくてもかまいません); the typed towel_q takes 〜なくてもいいですか／かまいませんか and なければなりませんか. g-tate (vault "Vたて (juuri tehty)"), created here because this quest comes before day55-kaiseki (ruling 6: たて in an all-profile quest): manju (蒸したて), rice (炊きたて ×2, 焼きたて). Review: g-temo-kamawanai (浴衣で歩いてもかまいません), g-naide-kudasai (タオルは湯船に入れないでください).
- Etiquette slip: yukata — right side over left (the way the dead are dressed; hedged "many people see it as bad luck"); a third neutral option (the instructions sheet, a document node) keeps yukata_again at two options.
- Pins/readings: 大浴場 2114910 (lookup missed it), 蒸す 1356900 (むす), 城 1355710 (しろ), 帯 1410410 + reading おび (was たい). Readings fixed after the export: 様 さま (was よう), お二人様／お二人 おふたり(さま) (was おににん), この辺 このへん (was このあたり); お食事の間に (間 read ま) → お食事のあとで (dinner is in the room, so the futon is laid after it).
- Probes (real JMdict, /tmp/sidequest-day55, not committed): dinner_q 41 (16 keep, 9 → 18, 9 → 19, 7 wrong: はい, 大丈夫です, 二十時, 八時, 五時, お願いします, 何時でもいいです), towel_q 33 + a f-m rerun (7 wrong). First run 71/74: added the prefixes タオルを／タオル、 and the spoken 持ってかなくても (the engine does not expand 〜てく). Final 74/74.
- 大丈夫です／はい alone to the dinner question are in no list: they don't say which time.
- Length: 21 nodes; 20 teach words on the main path (22 via the instructions sheet).

## Decisions

## Claude review (2026-12-23)

Read in full; no changes. Set `review: ai-checked`.
