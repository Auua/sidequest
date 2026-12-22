# AI cross-check: day19-bonenkai

prompt: content/REVIEWING.md · input: review/day19-bonenkai.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

## Gemini run 2026-12-22: not run

`npm run ai-review day19-bonenkai` was blocked by the monthly spending guard (~$1.95 of $2.00 used, next request estimated up to $0.063). No request was made; limits were not raised. Re-run in January, then set `review: ai-checked`.

## Decisions

Decided by the implementer (Claude).

### Author self-check, 2026-12-22 (Claude, Opus)
- 読み lines read in the export: 寒波 かんぱ, 指先, 会費, 4,000円 よんせんえん (merged), 終電, 臨時, 七時 しちじ, 九時 くじ, 僭越ながら (one expression), 音頭, 取らせ (base 取る), 一年 いちねん, 一回 いっかい (was いちかい: pinned), 噛ま (base 噛む), 支え (base 支える), 瓶 びん, 両手, 熱燗 あつかん, 注ぎ つぎ (base 注ぐ つぐ, not そそぐ), 何でも なんでも (was なにでも: pinned), 無礼講, 不満, 遠慮, 上機嫌, 朝会 ちょうかい, 二次会, 予想, 頼り.
- Popup senses (export `(teach)` rows): 臨時 "special; extra" (1555610 s2: 臨時の電車), にぎやか "lively (party, voices)" (1463480 s2), 噛む "to fumble one's words" (1209240 s3), 会費 and 障害 authored glosses as in day5 / day15, 挨拶 "speech" (1151120 s2), 乗り越える "to get through" (1354770 s2). 軽い shows s1 "light; feeling light", which covers 心が軽い; 遠慮 s1 "reserve; restraint" fits 遠慮しないで.
- Continuity with docs/canon.md, day16-speech-ask, day18-toast-practice and news day18/day19: Fri 18 Dec, まるや, 19時, 会費 4,000円 to the 幹事 田中先輩 at the door; 部長 speaks first, then her toast. The toast is her day-18 final script word for word and in its canon order: part 2, the topic sentence per toast_topic (unset → release), the toast_extra line (unset → thanks), 来年は、もっといい一年になると思います, 来年もよろしくお願いいたします, グラスをお持ちください。乾杯！ (the day-18 canon as fixed in f8e6162). The toast holds no apology for the outage (day-18 canon); the day-19 slip is the 無礼講, not the toast. She tripped over 僭越ながら on day 18; tonight the typed opener is the callback (田中先輩: 一回も噛まなかった). The cold spell lasts into tonight (arrive, 熱燗, the close); the news's busiest party night and extra train after the last one are in tanaka_fee and close_home.
- Grammar: 普通形でしょう（↘） (new note g-deshou, vault "普通形でしょう (todennakoisyys)") is modelled by 田中先輩 (帰りの電車は混むでしょうね) and 部長 (来年は、もっと忙しくなるでしょう) before the typed target suzuki_ask (たぶん、二次会もあるでしょう). All examples are party guesses, none weather or a person present (brief override). とても／あまり (new note g-totemo-amari, vault "とても・あまり (hyvin, ei kovin)"): とても in cheers and buchou_pours, あまり in the typed target decline (お酒はあまり強くないので、…), modelled again by drink_little / buchou_ok. Both vault ids were checked by validate with VAULT_DIR set (a wrong id errors). Tatoeba examples: 111332, 142006, 193139 (でしょう); 223658, 82130, 77647 (とても／あまり). Review: g-ga-s2, g-to-omou (toast lines), g-noha-desu (toast_team).
- Branches (R15): decline — accepting a drink (いただきます, 少しだけ) is correct Japanese and branches to drink_little, then rejoins; plain polite declines without あまり (もう結構です, お酒は弱いので) go on to buchou_ok, whose line models あまり. Bare 大丈夫です／いいです are ambiguous after an offer and are in neither list (tested as misses). suzuki_ask — と思います／かもしれません／あります／分かりません／聞いてみましょう branch to deshou_note (a guess can also be said with でしょう), then rejoin; だろう is the plain form of the target and goes on.
- Typed answers probed with the real JMdict (101 probes, /tmp, not committed): all as intended after fixes. Misses found and fixed: kanji 頂きます (not matched from いただきます; listed), ビールどうぞ / ビール注ぎましょうか (particle dropped), あんまり (listed), お酒あまり… (particle dropped), お酒弱いんです. Engine gap: the contraction ときます (遠慮しときます, やめときます) is not expanded (only とく／といて／といた are), so those spoken forms are listed by hand with a YAML comment.
- Etiquette: the 無礼講 slip (complaining about 部長's 朝会 to his face) names the social point (basic respect stays; a complaint about the boss himself can be remembered, even as a joke), is hedged (多いです, ことがあります), and its en is a plain translation. mureiko_again offers only the two good answers (each opening with すみません、冗談です).
- Profiles: no partner; 部長's en line avoids naming the player's gender ("for the toast, I'll hand over to you"); 鈴木さん is "he" (canon).
- Length: 29 nodes (≤30); 21 teach words in the quest, 19 on the plain path (軽い once per ending; 支える only with toast_extra thanks; 予想 only on the deshou_note branch).

### Language review (Claude Opus), fix round 1, 2026-12-22 (task-14-review.md)
- Spec miss / Important 2 (g-deshou): applied. Weather examples replaced with non-weather Tatoeba sentences (111332 party guess first, 92145 たぶん, 99135 a reasoned guess; ids checked in data/raw). The lead example is now 二次会もあるでしょう. Text fixes: not for what you clearly know or can see (no longer "a person in front of you"); not for your own plans or actions (私は明日行くでしょう → 行くつもりです／行くと思います); casual speech uses だろう (more common among men) or と思う, not でしょうね as a casual form. The en follows.
- Important 1: applied. decline gains the reason alone (〜ので／〜なくて, with すみません／ありがとうございます。でも), お気持ちだけいただきます, 遠慮します, ウーロン茶にしておきます／にさせてください, 今日はウーロン茶にします, お茶にします, もう十分です／いただきました, お水をください, 〜ので、すみません; the drink branch gains はい、 and 一杯だけ. pour_input gains お注ぎしてもよろしいですか／いいですか, お注ぎいたしましょうか, ビール、いかがですか, ビール、注ぎます and the prefix 部長、ビールでよろしいですか。
- Minor 1: applied. The hand-listed ときます forms and their comment are removed (engine fix 6d4c251); 遠慮しときます／やめときます still go on (probed).
- Minor 2: per controller ruling, kanji 頂きます is left to the engine fix (the two hand-listed lines are removed). Added openers: 僭越ではございますが…務めさせていただきます, 乾杯の発声をさせていただきます (with/without 僭越ながら), ご指名いただきましたので…, 僭越ながら、ご指名により….
- Minor 3: applied. nijikai option 2 is now すみません、今日はこれで。お先に失礼します。
- Minor 4 (optional): applied. 田中先輩 says すごく良かったよ (casual); とても is still modelled in arrive, buchou_pours, drink_little and the closes, and g-totemo-amari is taught at buchou_pours.
- Minor 5: applied. 聞いてみよう added; guesses about the second party itself (たぶんカラオケでしょう, 田中先輩が予約しているでしょう) go on too.
- Minor 6: the test now covers all 3×2 toast combinations plus topic-only, extra-only and unset.
- Probes: the reviewer's 82 (/tmp/day19-review) pass 82/82; my own 119/119 (real JMdict).
