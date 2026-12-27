# Review: day193-clock-day

prompt: content/REVIEWING.md · input: review/day193-clock-day.md

No Gemini in Build 28: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; office 昼 (ruling 5; C). 27 nodes, 23 teach words; no variants (the player speaks polite only).
- Choices for ruling 5: news 193 (the station's 大時計 above the gates, over forty years old, cleaned early this morning) via 中村さん and 部長, who saw the 駅員 up a ladder at about 七時. 部長's watch: silver, hand-wound, a gift from his father when he joined thirty years ago (canon 184); he winds it every morning (一日の始まり); it gains about a minute a day, so he sets it by the 大時計 at the gates each morning; today he watched the cleaning and forgot. Typed: compared with the PC (12:36 vs 12:35): one minute fast. Team: 鈴木さん's radio-set smartwatch shows 「試験まで　九日」; 高橋さん keeps his five minutes fast (an 大阪 habit; useless, his wife laughs); 藤井さん has only her phone (now wants a watch); 中村さん: the wall clock is two minutes slow; the player sets it; 部長 rechecks by the 大時計 on the way home.
- Slip: c_react option 3 (スマホがあるのに…面倒じゃないですか？) → 部長: the bother is the nice part; only one of this → c_react_again (two apologies).
- Targets: g-kai-dai on buchou_compare (比べてみてくれるかい？), diff_q (どうだい。何分ずれてる？), buchou_team (合ってるかい？), buchou_tease (意味がないんじゃないかい？), buchou_wall (直してくれるかい？); g-renyoukei-meishi on buchou_gift (入社のお祝い／一日の始まり), buchou_wall (二分の遅れ), buchou_home (帰りに), close (昼休みの終わり). New vs day97 (おじいちゃん) and day64. 部長 uses かい／だい to his staff only, as the note says.
- Pins: 時の記念日, 大時計, 手巻き (glosses), 進む 1365980/6 (clock fast), 遅れる 1589040/4 (clock slow), 遅れ 1422020/1 (noun only), 終わり 1589590/1 (reading override with base 終わり, noun), 改札 1200840/2. Readings: 何分 なんぷん, 何本 なんぼん, 一本 いっぽん, 一分 いっぷん, 二分 にふん, 五分 ごふん, 九日 ここのか, the clock times.
- validate warnings kept: 六月十日, 四十年, 三十年, 何本, the clock times (merged), 時の記念日, 手巻き (glossed), 買える, 父様, 遅れる in hints.
- Sources: all authored (Tatoeba's 私の時計は一分か二分進んでいるかもしれません was a usage check).
- Probe (real JMdict, f-m): diff_q 44 inputs: 一分／いっぷん／1分／１分, with 進んでいます(ます／ますね／いるようです／いると思います／いらっしゃいます)／早いです／ずれています(ます), ぐらい／ほど／だけ, 部長の時計が／は, 部長のほうが, パソコンより, ちょうど一分です, bare 一分, fillers: all accepted; 一分遅れています(ます), 一分遅いです, 二分, ぴったり, 合っています, 五分, 一時間, 三十五分, わかりません, はい rejected. 0 unexpected. Plain 一分進んでる to 部長 is not accepted (register; the hint asks for です・ます).

## Claude review (2026-12-27)

Read in full; the station clock agrees with news 193; 部長 plain and warm (〜かい／〜だい, g-kai-dai); 高橋さん's 妻 agrees with canon; 十分 pinned じゅっぷん. No changes. Set `review: ai-checked`.
