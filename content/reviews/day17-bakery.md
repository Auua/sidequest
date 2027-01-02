# AI cross-check: day17-bakery

prompt: content/REVIEWING.md · input: review/day17-bakery.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

## Gemini run 2026-12-19: not run

`npm run ai-review day17-bakery` was blocked by the monthly spending guard (~$1.95 of $2.00 used, next request estimated up to $0.06). No request was made; limits were not raised. Re-run in January, then set `review: ai-checked`.

## Decisions

Decided by the implementer (Claude).

### Author self-check, 2026-12-19 (Claude, Opus)
- 読み lines read; fixes before commit: 生地 pinned きじ (not せいち "birthplace") with JMdict 1379330 sense 2 "dough"; りんごパン merged (as in news-day17, authored gloss); 第一位, お一人様, 焼きたて, 三十分, 一つずつ merged; 買え／待てる in hints get their base verbs. The bare-number merges 二個／二十人 were dropped (they left the token without an entry); kuromoji reads them にこ／にじゅうにん correctly.
- Popup senses (export `(teach)` rows): 焼く "to bake" (1350600 s2, not "to burn"), 寄る "to stop by" (s3), 番 "(one's) turn" (2022640 s2), 届く "to be delivered" (s2), 地元 "local" (s2), 一位 "first place" (1161020, not the yew), 我慢 "self-restraint" (s2), 割り込み "queue jumping" (s1), 最後尾 "end (of a line)". The other cards show the sense the scene means.
- Continuity with news-day17 and docs/canon.md: Wed 16 Dec, 夕方, after work; the りんごパン with apples grown in the city (市内でとれたりんご) won first place at the prefectural contest; the queue since yesterday (the baker: きのうから列が切れなくて) is kept and grows while she is inside. The baker's line echoes the news quote (地元の人に食べてもらいたくて作った). Her first visit (the baker asks how she heard of the shop).
- Bread logic for the target: the dough is made from wheat, which disappears into it (から作られる); the apples stay visible inside, so they are 入っている. The sign, the clipping, made_ok and made_side all use から with 小麦 only. りんごから作られています and 小麦で作られています are not wrong as answers to the woman's question, so they branch to made_side, where she reads the sign out with 小麦から作られている.
- によって is the agent of a creative act (店主によって焼かれています on the sign, 店主によって作られた on the clipping), the vault note's sense; written style (sign, newspaper), as g-niyotte says. The "depending on" sense (店によって違う) is day 100's and is only mentioned in the note.
- Register: the baker 接客敬語 (お待たせいたしました, お決まりでしょうか, 〜となっております, お知りになりましたか, ご覧になった, 並んでいただいている); the man and the woman in the queue polite to a stranger; the player polite. The baker's gender is never stated (en avoids "he").
- Branches (R15): ask_made (above); ask_order: three or more breads is a realistic order the sign limits, so it branches to limit (お一人様二個まで, two are packed) and rejoins; ask_hear: the queue, a friend, passing by or 前から知っていました are correct answers the scene doesn't rule out, so they branch to hear_side and rejoin. A bare はい is rejected everywhere (tested).
- Typed answers probed with the real JMdict (54 probes, /tmp, not committed): all as intended after adding the で forms to the ask_made branch and 生地が／りんごパンは prefixes. Not matched: 林檎パン in kanji (the merged りんごパン has no JMdict entry, so its kanji spelling is not generated); the name is only ever shown as りんごパン, so it is left out.
- Etiquette: the slip (入り口は空いている。とりあえず中に入って、パンを見てみよう。) names the social point (going in past a queue outside a popular shop can look like cutting in; join the end first, or ask the last person), hedged (ふつうです, ことがあります), and its en is a plain translation. queue_again offers only the two good options.
- Length: 21 nodes (≤30); 21 teach words in the quest, 18–19 on any one path (割り込み only after the slip, 最後尾 only on last_man, 本日 only on limit).

### Language review 2026-12-19 (Opus, task-11-review.md): Needs fixes; all applied
- #1 applied: the sign says 毎日、店主によって一つ一つ焼かれています (was 毎朝…一つずつ), so it agrees with 焼きたて and the baking smell at 夕方; hints, header and canon updated. The apples still arrive 毎朝 (baker_talk).
- #2 applied: readings 入り口 いりぐち, 米 こめ (baker_talk note), 紙 かみ (outside note).
- #3 applied: ask_made rebuilt as generated grids (そう／んです／みたい endings, the sign's own wording, 小麦から作られたパンで…, りんごも／たっぷり／地元の・中に市内のりんご, reversed order without 生地は, contest-first and 看板によると openers, 。-split sentences; ~6.6k answers); its branch widened (apple tails with んです／そうです／パンです, 小麦とりんごで作られたパンです, contest grid, 一位のパンです, 甘いパンです). ask_order: one grid of number × 13 endings (incl. でいいです, お願いできますか, もらいます, ほしいです, 買いたいです), same for the limit branch. ask_hear: テレビ／ネット／スマホで見ました grid, はい、今朝の, ニュースを見て知りました etc.; 新聞, SNS／インスタ, 同僚／家族, 通りがかり, 家が近いので branch to hear_side. Probes: /tmp/sq-rev11 (133) and /tmp/sidequest-day17-bakery re-run.
- #4 applied: 小麦で作られています stays on the branch; the two hints.ja that modelled で now say 〜を使って.
- #5 applied: g-niyotte scoped to creation verbs, with に normal for 読む／使う／愛する (この歌は多くの人に愛されている).
- #6 not applied: a 造る line is not needed for this scene (optional in the review).
- #7, #8, #9, #10 applied: 寒い中、; 一つ一つ; 【レジの横に貼ってある新聞の記事】 (パン屋 kept, matching the news); ask_hear opens with 今日はたくさんの方に来ていただいて…….
- #11 (下さい in kanji not matched) is an engine matter, left to the controller.
