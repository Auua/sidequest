# Review: day24-plan

No Gemini in Build 4: the controller adds the language review and its decisions below.

## Author notes (Claude, Opus, agent D, 2026-12-23)
- Sources: all lines `authored`. Note examples: g-ba Tatoeba 182480 (急げば間に合います), 182481 (急げばバスに間に合うよ), 1179491 (また何かあれば聞くよ); g-doko-ka Tatoeba 201037 (どこかで会いましょう), 148116 (週末はどこかへいきたいなあ), 158168 (私は何か食べたい).
- Story: Wed 23 Dec night, f-m only (ruling 6). ハルト refers back to Monday's LINE (月曜に送った店: ルーチェ, ruling 4) and has booked 七時半; meeting 七時 in front of the station (駅前の広場, by the illuminations, not the usual 改札), set tonight as canon asked. time_think shows 定時 六時 (ruling 1), 部長's 定時で帰りましょう (day24-standup) and the trip (under 三十分) before he asks. The illuminations run until 十一時 (day-24 news). The present stays a secret (day 21); he has bought hers. last_look mentions the paper bag with the gloves, true whether or not it was wrapped (gift_wrapped not read).
- Grammar: g-ba (new note, vault "～ば (jos, ehto)"): typed target time_answer (六時に出れば、間に合うと思う), ハルト's 六時に出れば、余裕だな (time_plain) and 何かあれば、LINEして (meet_place). g-doko-ka (new note, vault "どこか・なにか (jokin paikka, jokin asia)"): typed target after_ask (少しだけ、どこか行かない？), 何か食べたいもの (food_choice), 何かあれば, どこか、か (after_where), どこかで (after_illum, after_home), 何か、ヒントだけでも (tease_reply). Vault ids checked by validate.
- Branches (R15): time_answer: a plain yes (大丈夫, 間に合う, 六時に出られる, 七時でいい, 〜たら／と) → time_plain (he models 出れば). after_ask: a named plan (イルミネーションを見に行こう…) → after_illum; going home → after_home; both lines model どこかで and rejoin.
- Slip: reply_choice option 3 (a bare 了解。) → etiquette note (hedged) → reply_again with only the two warm replies; partner +1 only on a first warm reply.
- Pins (export checked): いよいよ s2 "at last, finally", ずつ "apiece, each", 頼む s2 "to order" (頼める pinned to base 頼む), コース s6 "full-course meal", そういえば merged ("now that you mention it"), 覚える authored gloss "to remember…" (JMdict has only memorize／learn), 待ち合わせ authored gloss as day21-haruto-call. なんだろうな written in kana (kuromoji reads 何だろう as なにだろう).
- Probes (real JMdict, f-m, /tmp/sidequest-day24-plan, not committed): 104/104 as intended (time_answer 40, after_ask 40, goodnight 24), after one fix round (会社出れば without を, 寄ってかない, イルミネーション見… without を, more good-night prefixes).
- Length: 21 nodes, 25 teach words (the main path teaches 21).

## Controller language review (Claude, 2026-12-23; no Gemini)

Read every line, option, accept grid and hint; checked flags (gift_item, gift_wrapped) and canon.

**Decisions:** none needed. ルーチェ, 7時半 booking, 7時 at 駅前の広場 and the illuminations until 11時 match canon and the day-24 news; ～ば and どこか／なにか are drilled naturally.
