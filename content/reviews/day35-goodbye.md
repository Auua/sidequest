# Review: day35-goodbye

## Author notes

Written by the implementer (Claude, Opus), 2026-12-23. No Gemini in Build 5; the controller adds the language review.

- Sources: all lines authored. The g-sou-desuka note's examples are tatoeba:5955917 (そうですか。) and tatoeba:12655044 (そうですか、良かったです！).
- Scene: Sun 3 Jan, 朝 at the 実家 (no-walk slot, away jikka). 母's おせち leftovers (osechi_dish: datemaki → a whole 伊達巻; nishime or unset → lots of 煮しめ), a callback to day 22's 二、三日 (typed), 母's お饅頭 for 佐藤さん with 佐藤さんによろしく (the 母がよろしく that day35-back passes on), 父's stiff そうですか。 after she says work starts tomorrow (typed: 明日から／四日から), his news that おばあちゃん wants to see her town in spring (the three of them plan to visit), おばあちゃん's いつでも帰っておいで, the お隣のおばさん of the 実家 with the day's Uターンラッシュ news (typed そうですか target), the goodbye, 父 drives her to the station.
- Choices: そうですか is drilled where it is natural, in polite talk with an older neighbour; with family the player uses そうなんだ (news_reply options), and 父 himself says そうですか (his stiff register). Casual そうなんだ／そっか to the neighbour (who has known her since childhood) is correct Japanese and branches to neighbor_casual. The day-35 news is referred to only loosely (新幹線がすごく混んでいる) since its wording was not in this tree.
- f-m: 母 also sends regards to "the person you were on the phone with on New Year's night" (day33-akeome is f-m only, a call at the 実家); 母 never learnt ハルト's name (day 7), so she does not name him. Its reply options are an f-m variant.
- Etiquette: お邪魔しました to her own family (hedged).
- Pins: 戻る s2, 休む s2 (rest), 送る s2 (see off), 積む s2 (load), 振る s1 (wave), 持つ s4 (keep), 伊達巻 s2, 詰める s1, 土産 1445360 s1, 饅頭 1574480 (not mantou), よろしく 2835139, おせち 2122790. Readings: この辺 このへん, 二、三日 にさんにち, 四日 よっか, 三人, 保冷剤.
- Probe (real JMdict, /tmp/sidequest-day35-goodbye, f-m and m-m): 85/85 as intended after one round (added でしょ beside でしょう — the engine does not expand it —, 月曜から, 一月四日から, 2、3日, 早めに出ます). Rejected on purpose: 一週間, 三日, 五日ぐらい, うん (keep_q); 五日から, 来週から, 今日から, うん (dad_work); はい, わかりました, ありがとうございます, 気をつけます, 大丈夫です, そうです, 本当ですか (neighbor).
- Length: 25 nodes; 26 teach words in the quest, about 24 on one path.

## Claude review (2026-12-23)

Read in full. No changes. Checked: work restarts Mon 4 Jan (Month 2 outline); uchi/soto slips (お母さん to 佐藤さん; お世話になりました to her own family) go to retry nodes; 父 keeps his stiff polite speech. Open: the f-m 母 tease names a phone call on 元日 night; confirm against day33-akeome when it merges. Set `review: ai-checked`.
