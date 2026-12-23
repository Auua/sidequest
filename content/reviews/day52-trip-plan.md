# Review: day52-trip-plan

prompt: content/REVIEWING.md · input: review/day52-trip-plan.md

No Gemini in Build 8 (Anna): the controller does the language review and records it with its decisions below.

## Author notes

Written by the implementer (Claude, agent D), 2026-12-23. All lines `source: authored`; the grammar note's examples are Tatoeba sentences (g-tte: 3583593, 10145727, 3400928). Readings read line by line in the export; popup senses checked in the `(teach)` rows with the real JMdict.

- Scene: Wed 20 Jan, home 夜, `profiles: [f-m]`, LINE (presentation: phone). Ruling 2: 雪野温泉 (特急 two hours, one change at 北川駅), 旅館「やまゆり」 (dinner and breakfast; 大輔 recommended it), 雪野スキー場 ten minutes by bus; Sat–Sun, one night, two people. She offers to phone tomorrow (day53-ryokan-call) because ハルト works late again and, keeping his day-48 promise, says so up front. The controller's news note (day 52: マイナス五度, the coldest morning) is in the opening line.
- Assumed from day 50 (written in parallel): the weekend itself is already agreed (ruling 1: she asked 部長 on day 50 to leave on time on Friday for the trip); tonight they choose the place. ハルト asks 今日、仕事どうだった？ rather than naming the demo, so the quest doesn't depend on whether she told him about it.
- Grammar: new g-tte, both uses: topic (h_onsen 雪野温泉って知ってる？, h_snow 雪の中の温泉って、最高だな; typed tte_q スキー場って近いの？) and quote / hearsay / naming (h_info …きれいだって言ってた, h_ski 〜っていうのがあって／バスで十分だって, h_ryokan 「やまゆり」っていう旅館／うまいって; typed quote_q 天気予報で、週末も雪だって言ってた). Ruling 6: って is taught for all profiles in day53-ryokan-call. Review: g-dake-da (h_info 一回乗り換えるだけ).
- Etiquette slip (stay_choice): a bare どっちでもいい while he plans; hedged; stay_again offers the two warm replies with ごめん; partner +1 on either warm reply.
- Branches (R15): demo_q — a tired answer (疲れた／大変だった／緊張した) → h_tired, rejoins. tte_q accepts は／も questions too (correct casual; the hint steers to って); quote_q accepts と言ってた and 雪らしい (correct, stiffer or without って). Plain casual register throughout, as to the partner.
- Pins: スタンプ s2, 格好 s2 (appearance, dress), 助かる s3 (to be helped), 大寒 s2 (the solar term). Readings: 十分 じゅっぷん, 二人 ふたり (was ににん), 雪野温泉, 北川駅, 夕飯, 朝飯, 浴衣.
- Probes (real JMdict, /tmp/sidequest-day52-trip-plan, not committed): 161 probes (40 demo_q, 40 tte_q, 40 quote_q, 41 book_q), wrong ones included. First run 149/161 (すごくうまくいった, 近いんですか／近いのかな, 言っていた, 雪らしい, 天気予報によると, 私が電話しようか, 予約しておく); all added; final 161/161. あたしが電話する is not credited (engine maps only 私 ⇄ わたし, by design).
- Length: 23 nodes; 15 teach words.

## Decisions

(controller's language review)

## Claude review (2026-12-23)

Read in full; no changes. Set `review: ai-checked`.
