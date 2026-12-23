# Review: day37-gym

## Author notes

Written by the implementer (Claude, Opus, agent C), 2026-12-23. No Gemini in Build 6; the controller adds the language review.

- Sources: all lines authored. Grammar-note examples: g-temo-kamawanai tatoeba:140376, 149523, 196646, 155506; g-koto-meirei tatoeba:11145458, 2030676, 2393519, 10713625.
- Scene: Tue 5 Jan, 夜, 駅前のジム (station away slot), after work, following her day37-goals decision. The 新春入会キャンペーン poster (no 入会金 until 31 Jan). Staff (`gym-staff`, 接客敬語): 見学だけでもかまいません → first (both fine; a look round adds tour). Price plans (document): レギュラー 七千七百円 (every day 七時–十一時), ナイト 五千五百円 (weekdays from 五時, weekends all day), 入会金 三千三百円 → free until 31 Jan. The rules sheet (document; six rules in 辞書形／ないこと). staff_rules: towel and wiping; イヤホンで聞いてもかまいません; drinks with a lid. ask_today (typed てもかまいませんか target; てもいいですか／使えますか／体験できますか accepted). A free trial (towel and shoes lent: お貸しします, a review of day 36's お～する). Twenty minutes on the bike, someone waiting → wipe choice (leaving it unwiped is the slip → wipe_again). quiz (typed: タオル and 室内用のシューズ, order-free, as nouns, 〜こと or 〜を持ってきます; one item alone branches to quiz_more, where the staff adds the other with 〜こと). decide: ナイト／レギュラー (gym_member true) or think it over (false); two closes.
- Choices: the plan she picks is not tracked (only `gym_member`). 〜こと is shown as written rules and in the staff's quiz_more line; the player types こと forms in the quiz (accepted). The staff's quiz (持ってくるものは何でしたか) has 何 pinned なん.
- Pins: 拭く 1357240 (written in kanji so typed ふく matches), 得 1454490 s1, 見学 1259440 s1, 貸す 1411160 s1, 譲る 1357030 s2. Readings: 何 なん; お貸し／お待ち／お忘れ with their base verbs.
- Probe (real JMdict, /tmp/sidequest-day37-gym, f-m): 82/82 as intended after one round (added 使っていいですか／使ってみていいですか). Rejected on purpose: はい, 使います, 使ってください, 入会します, 使ってもかまいません (a statement), 使わないでください, 見学だけします (ask_today); はい, 水です, 会員証です, お金です, タオルと水です, 鍵です, 何もいりません (quiz).
- validate warnings kept: 黙々と (JMdict has 黙々; not taught), 一月三十一日 and the three prices (merged numbers), 二十分 (duration), 試せる and せる (potential／causative in accepts and options).
- Length: 23 nodes; 21 teach words in the quest, 17–19 per path.

## Claude review (2026-12-23)

Read in full; no changes. Set `review: ai-checked`.
