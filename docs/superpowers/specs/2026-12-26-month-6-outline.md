# sidequest — Month 6 outline (days 176–210)

Status: draft (2026-12-26). Continues `2026-12-25-month-5-outline.md` with the same rules: rhythm B (weekdays 2–3 quests, weekends 3), a daily news item written for the game, bedtime review every night, romance `f-m` only. Day N's date = 29 November 2026 + N: day 176 = Mon 24 May 2027 … day 210 = Sun 27 June 2027.

## Intent

Month 5 gave a second quest to 105 one-quest points. The vault (`vault-suggest --jlpt N5,N4,N3`, 2026-12-26) still has, among points that are not known:

- **29 shaky or learning points in only two quests** (all N5/N4),
- **39 new N5/N4 points in only one quest** (mostly early basics: いつ, どれ, そうですね, Vすぎます…),
- **60 new N3 points in only one quest** (taught days 44–140).

Month 6 is the **second consolidation month**: every quest brings back two or three of these points, with the same rule as Month 5 (`teach: { grammar: [g-id] }` on a node every profile sees, the existing `g-*.yaml` note, no new notes). Order: shaky/learning first (weeks 26–27), then the N5/N4 new points (weeks 27–29), then the 37 oldest N3 points (weeks 29–30). The 23 youngest N3 points (first taught days 128–140) are left for Month 7.

The story moves through 梅雨: phase 2 of the 大川商事 work (井上さん's notebook screen and the waiting count) from the formal yes to go-live on Fri 25 June, 藤井さん's first tests and her probation review, 鈴木さん's cloud exam (security is his weak spot) on Sat 19 June, the 除湿機 at last, 梅シロップ with 佐藤さん and 蓮くん, 陽太くん's tests, 父の日, and in f-m the 月見寺 hydrangeas with ハルト on Sat 12 June.

## Goals
- **Third and second homes.** The "Bring back" column assigns 105 targets: 29 shaky/learning (3rd quest), 39 N5/N4 new (2nd quest), 37 N3 new (2nd quest). Each target is listed once.
- **Re-run `vault-suggest` at each build.** A point Anna has since marked known gives its slot to a weaker one; a target already in ≥3 quests (shaky/learning) or ≥2 (new) gives its slot to a one-quest point. Record swaps in the plan.
- **Engine fixes (Build 26, Task 1):** the four reading notes from Month 5: a merged 八時十分／八時五十九分 before の reads 十分 as じゅうぶん; 脅かす reads おびやかす; a typed 8:30 with a colon is not accepted; kana 〜こいりください without を tokenizes いり as いる.
- **Two new away places:** `denki-store` (駅前の家電量販店, day 179) and `planetarium` (市のプラネタリウム, day 181). Everything else uses existing places (`temple`, `soba-ya`, `train-local`, `showroom`, `depato`, `town-shrine`, `izakaya`, `dentist`, `post-office`).
- Keep every arc moving (carry-over ≥ 30% per week).

## Non-goals and anti-goals
Same as Months 1–5. News stays fictional. A target that doesn't fit its scene moves to another day rather than being forced in. The N5 basics are brought back in natural adult use (a tourist asks いつ／どこ, a waiter's ご注文は, the clock day's 今何時), not as a beginner drill. Romance stays `f-m`; other profiles get the same day with 藤井さん, 美和さん or 田中先輩.

## Arcs
- **大川商事 phase 2:** 森課長's formal yes (day 176) → planning (177) → 藤井さん's tests for the waiting count (178) → 井上さん's notebook-screen sketch (179) → kickoff call with 松田さん (183) → design (185) → build and failing tests (190, 192) → screen demo to 高橋さん (194) → release date fixed for Fri 25 June (197) → checklist, rehearsal, the last bug (204–207) → go-live at the showroom (208).
- **藤井さん:** her first tests (178), the chain off her bicycle in the rain (183), her first solo bug fix (187), locked out (192), a failing test blamed on her that she didn't break (199), 部長 asks the player about her probation (205; the result, 本配属 on 1 July, is a Month 7 carry-over).
- **鈴木さん:** two-week plan (186), 部長 lets him leave early (198), the team's good-luck (201), he passes on Sat 19 June (202), the celebration (204).
- **梅雨 at home:** the umbrella back (176), the 除湿機 at the electronics store (179) and its delivery (180), 梅雨入り on Sat 29 May (news), 部屋干し (182), クールビズ (184), the hot night (207).
- **Neighbours:** 佐藤さん's 梅 (181) → 梅シロップ with 蓮くん (188) → tasting it (196); 山口さん's summer reading list (185, 199); 茅の輪くぐり at the shrine (209).
- **Family:** 陽太くん's tests (178) and results (187), his match video (188); 父の日: asking 母 (196), the present (197), posting it (200), the call with 父, polite as ever (203); おばあちゃん's blood pressure better (203); the お盆 dates (210).
- **f-m:** the planetarium on the rainy Saturday (181), 月見寺 plans (189, 194), the hydrangea day trip Sat 12 June (195), ハルト asks about a present for his own father (198, 202), a July 花火大会 invitation (209). Other profiles: 美和さん at the planetarium, 藤井さん to 月見寺 and the 父の日 shopping.

## Calendar

Types: **C** choices, **T** typed, **D** document, **P** phone/LINE. *(away)* = backdrop scene via the station. "Bring back" = reinforcement targets (grammar note ids); **SL** marks shaky/learning points.

### Week 26 — 24–30 May: the formal yes

| Day | Date | News | Quests | Bring back |
|---|---|---|---|---|
| 176 | Mon 24 May | 梅雨前線、北へ | `day176-umbrella-return` station 朝: the yellow loan umbrella back, the ¥500 deposit (C T) · `day176-formal-answer` office 夕方: 部長 reads 森課長's formal yes to phase 2 (D C) | g-nakereba-naranai SL · g-jisho-jikan SL · g-itsu |
| 177 | Tue 25 May | 図書館で雨の日のおはなし会 (good news) | `day177-phase2-plan` office 昼: planning phase 2 with 高橋さん and 藤井さん (C T) · `day177-miwa-line` home 夜: 美和さん's first lesson, the 肉じゃが and her notebook (P) | g-yotei SL · g-te-kara SL · g-kara-tsukurareru SL |
| 178 | Wed 26 May | 中学校、あすから定期テスト | `day178-fujii-tests` office 昼: 藤井さん writes her first tests (C T) · `day178-yota-line` home 夜: 陽太くん the night before, 健太さん's English words (P) | g-tewa-ikenai SL · g-to-iimasu SL · g-wa-go-de-nan |
| 179 | Thu 27 May | 除湿機の売り上げ、伸びる | `day179-notebook-screen` office 昼: 井上さん's notebook-screen sketch on video (C) · `day179-dehumidifier` denki-store *(away, new)* 夕方: choosing a 除湿機 (C T) | g-hou-ga SL · g-douyatte-dono SL · g-ikutsu |
| 180 | Fri 28 May | 週末、梅雨入りか | `day180-team-lunch` office 昼: 鈴木さん's exam date, 高橋さん's 大阪 rain story (C T) · `day180-delivery` home 夜: the 除湿機 arrives, 佐藤さん sees the box (C) | g-jidoushi-tadoushi SL · g-jidoushi-te-iru SL · g-kamoshiremasen SL |
| 181 | Sat 29 May | 関東甲信、梅雨入り | `day181-planetarium` planetarium *(away, new)* 昼 (f-m with ハルト, others with 美和さん) (C T) · `day181-sato-ume` home 夕方: 佐藤さん's 梅 order (C) · `day181-konbini` konbini 夜 (C T) | g-mieru-kikoeru SL · g-tara-ta SL · g-ga-suki SL |
| 182 | Sun 30 May | 雨の日曜、映画館にぎわう | `day182-room-dry` home 昼: 部屋干し with the 除湿機, the manual (D C) · `day182-fujii-visit` home 夕方: 藤井さん borrows the 除湿機 idea (C) · `day182-mama-call` home 夜: 母 on おばあちゃん's テレビ体操 (C) | g-te-iru SL · g-shi SL · g-sou-desune |

### Week 27 — 31 May – 6 June: クールビズ and 梅仕事

| Day | Date | News | Quests | Bring back |
|---|---|---|---|---|
| 183 | Mon 31 May | 六月から電気代値上がり | `day183-kickoff2` office 昼: phase 2 kickoff call with 松田さん (C T) · `day183-fujii-bike` station 夕方: 藤井さん's chain comes off in the rain (C T) | g-you-to-omotte-iru SL · g-futsuukei SL · g-ukemi-mochinushi SL |
| 184 | Tue 1 Jun | 衣替え、制服も夏に | `day184-cool-biz` office 朝: クールビズ, 部長 without a tie (C) · `day184-supermarket` super 夕方: green 梅 and 氷砂糖 (C T) | g-totemo-amari SL · g-ni-mieru · g-ga-new-info |
| 185 | Wed 2 Jun | 梅の実、収穫始まる | `day185-waitcount-design` office 昼: designing the waiting count on reception's screen (D C) · `day185-yamaguchi` home 夜: 山口さん's summer reading list (C) | g-ichi SL · g-dore · g-no-mono |
| 186 | Thu 3 Jun | 歯と口の健康週間、あすから | `day186-suzuki-study` office 昼: 鈴木さん's last-two-weeks plan (C T) · `day186-dentist` dentist 夕方: the check-up, late from work (C T) | g-you-ni-mokuteki SL · g-tara-ii-desuka SL · g-te-sumimasen |
| 187 | Fri 4 Jun | 駅前に新しい本屋 (good news) | `day187-fujii-fix` office 夕方: 藤井さん's first solo bug fix, 高橋さん's praise (C T) · `day187-yota-result` home 夜: 陽太くん's test results (P) | g-nakanaka-zehi SL · g-deshou-q SL · g-ja-nai-ka |
| 188 | Sat 5 Jun | 町内で梅仕事教室 (good news) | `day188-ume-syrup` home 昼: 梅シロップ with 佐藤さん and 蓮くん (C T) · `day188-bookshop` station-shops *(away)* 夕方: the new bookshop (C T) · `day188-yota-match` home 夜: 母's video of 陽太くん's match (P) | g-niyotte SL · g-ga-s2 SL · g-ni-wo-yaru |
| 189 | Sun 6 Jun | 紫陽花、見ごろ近く | `day189-ironing` home 昼: summer shirts (C) · `day189-haruto-plan` home 夜 (f-m): 月見寺 train times with ハルト (P) · `day189-fujii-plan` home 夜 (others): 藤井さん wants to come to 月見寺 (C) | g-ima-nanji · g-oki-ni · g-doko-ka |

### Week 28 — 7–13 June: the hydrangeas

| Day | Date | News | Quests | Bring back |
|---|---|---|---|---|
| 190 | Mon 7 Jun | 熱中症、早めの対策を | `day190-input-screen` office 昼: building 井上さん's screen, 藤井さん's tests fail (C T) · `day190-pharmacy` pharmacy 夕方: drinks for the heat (C T) | g-sugiru · g-naide · g-shitte-iru |
| 191 | Tue 8 Jun | 外国人観光客、紫陽花の寺へ | `day191-matsuda-mail` office 昼: asking 松田さん about the screen colours (D T) · `day191-tourist` station 夕方: a tourist asks the way to 月見寺 (C T) | g-okuni-wa-dochira · g-doko-desuka · g-wa-dou-deshou-ka |
| 192 | Wed 9 Jun | 小学校でプール開き (good news) | `day192-tests-pass` office 昼: the tests pass at last (C T) · `day192-fujii-key` home 夜: 藤井さん locked out, the key found (C) | g-arimashita-hakken · g-basho-desu · g-gimonshi-ka |
| 193 | Thu 10 Jun | 時の記念日、駅の大時計 | `day193-clock-day` office 昼: 部長's old watch (C) · `day193-izakaya` izakaya *(away)* 夜: 高橋さん and 鈴木さん at まるや (C T) | g-kai-dai · g-gochuumon-wa · g-renyoukei-meishi |
| 194 | Fri 11 Jun | 暦の上で入梅 | `day194-screen-demo` office 夕方: showing 高橋さん the screen (C T) · `day194-haruto-weather` home 夜 (f-m): ハルト checks tomorrow's weather (P) · `day194-fujii-weather` home 夜 (others): with 藤井さん (C) | g-ka-question · g-sou-desuka · g-ja-arimasen |
| 195 | Sat 12 Jun | 月見寺で紫陽花まつり (good news) | `day195-train-tsukimi` train-local *(away)* 朝: the 九時十二分 local train (D T) · `day195-ajisai` temple *(away)* 昼 (f-m with ハルト, others with 藤井さん): the hydrangea path, the rules board (C T) · `day195-soba` soba-ya *(away)* 夕方: soba in the rain (C T) | g-nan-nani · g-na-kinshi · g-joshi-wa |
| 196 | Sun 13 Jun | 雨、各地で強まる | `day196-photos` home 昼: the photos, wet shoes (C) · `day196-sato-syrup` home 夕方: tasting the 梅シロップ with 蓮くん (C T) · `day196-mama-call` home 夜: 父の日 ideas with 母 (C) | g-te-yaru · g-gari · g-dake-de |

### Week 29 — 14–20 June: the exam and 父の日

| Day | Date | News | Quests | Bring back |
|---|---|---|---|---|
| 197 | Mon 14 Jun | 父の日の売り場、広がる | `day197-release-date` office 昼: go-live fixed for Fri 25 June with 森課長 (C T) · `day197-papa-gift` depato *(away)* 夕方: a present for 父 (C T) | g-wa-arimasen-ka · g-muke · g-ni-yoru-to |
| 198 | Tue 15 Jun | 梅雨の晴れ間、布団干し | `day198-suzuki-early` office 昼: 部長 lets 鈴木さん go home early this week (C T) · `day198-haruto-dad` home 夜 (f-m): ハルト asks about his father's present (P) · `day198-miwa` home 夜 (others) (C) | g-sasete-kudasai · g-jidoushi-shieki · g-baai-ja-nai |
| 199 | Wed 16 Jun | 図書館、読書感想文の講座 | `day199-fujii-blamed` office 昼: a failing test blamed on 藤井さん (C T) · `day199-yamaguchi` home 夜: 山口さん (C) | g-ukemi-direct · g-wake-ga-nai · g-a-so-bunmyaku |
| 200 | Thu 17 Jun | 郵便料金、秋に改定へ | `day200-post` post-office *(away)* 夕方: posting 父's present, the message card (D T) · `day200-ramen` ramen 夜: with 藤井さん (C T) | g-particle-no · g-te-kara-de-nai-to · g-chuu-juu |
| 201 | Fri 18 Jun | 週末は雨のち晴れ | `day201-good-luck` office 夕方: the team's good-luck for 鈴木さん (C) · `day201-haruto-line` home 夜 (f-m) (P) · `day201-tanaka-line` home 夜 (others): 田中先輩 from 横浜 (P) | g-to-ittemo · g-nai-koto-wa-nai · g-desho-daro |
| 202 | Sat 19 Jun | 資格試験、全国で | `day202-gift-shopping` station-shops *(away)* 昼 (f-m: for ハルト's father; others: with 藤井さん for hers) (C T) · `day202-suzuki-pass` home 夕方: 鈴木さん passed (P) · `day202-sato` home 夜 (C) | g-teki · g-kiri · g-mo-ba-mo |
| 203 | Sun 20 Jun | 父の日 | `day203-papa-call` home 昼: 父 calls about the present (C T) · `day203-cooking` home 夕方 (C) · `day203-grandma` home 夜: おばあちゃん's blood pressure is better (P) | g-to-iu · g-tari-shinai · g-ka-nanika |

### Week 30 — 21–27 June: go-live

| Day | Date | News | Quests | Bring back |
|---|---|---|---|---|
| 204 | Mon 21 Jun | 夏至、昼が一番長い日 | `day204-suzuki-party` office 朝: the team celebrates 鈴木さん (C T) · `day204-release-check` office 夕方: the release checklist (D C) | g-to-wa · g-beki · g-no-question |
| 205 | Tue 22 Jun | 大雨、電車に遅れ | `day205-train-delay` station 朝: the delay certificate (C T) · `day205-fujii-review` office 夕方: 部長 asks the player about 藤井さん's probation (C) | g-te-sumu · g-ni-shite-mo · g-no-deshou-ka |
| 206 | Wed 23 Jun | 地元の高校生、ロボット大会で優勝 (good news) | `day206-rehearsal` office 昼: rehearsal with 井上さん on video (C T) · `day206-sato` home 夜 (C) | g-saichuu · g-aida-ni · g-dakedo |
| 207 | Thu 24 Jun | 今年初の熱帯夜 | `day207-last-bug` office 夕方: a last bug the night before (C T) · `day207-hot-night` home 夜: the fan and the 除湿機 (C) | g-toki SL · g-you-ga-nai · g-temo-hajimaranai |
| 208 | Fri 25 Jun | 地元企業、受付に新システム (good news) | `day208-go-live` showroom *(away)* 朝: go-live at 井上さん's reception (C T) · `day208-celebrate` izakaya *(away)* 夜: the team at まるや (C) | g-toosu · g-ni-hanshite · g-to-iu-koto-wo |
| 209 | Sat 26 Jun | 夏越の祓、茅の輪の準備 | `day209-chinowa` town-shrine *(away)* 昼: 茅の輪くぐり with 佐藤さん and 蓮くん (C T) · `day209-haruto-hanabi` home 夜 (f-m): ハルト invites her to the July 花火大会 (P) · `day209-fujii` home 夜 (others) (C) · `day209-sento` sento 夕方 (C) | g-koto-wa-ga · g-gimonshi-temo · g-furi-wo-suru |
| 210 | Sun 27 Jun | 一年の半分、振り返り | `day210-half-year` home 昼: the half-year diary (D) · `day210-mama-call` home 夜: 母 on the お盆 dates; Month 7 begins (C) | g-to-iu-koto-da · g-no-dewa-nai-darou · g-kuse-ni |

**Count:** about 80 quests over 35 days, plus 35 news items. 105 reinforcement slots: 29 shaky/learning, 39 N5/N4 new, 37 N3 new.

**Left for Month 7** (N3, one quest, first taught days 126–140): g-ageru-kansei, g-anmari-kara, g-bakari-de, g-darou-to-omou, g-datte-mon, g-gatai, g-hazu-ga-nai, g-hodo-degree, g-koto-nominal, g-kurai-da, g-nagara-gyakusetsu, g-nai-to-end, g-nazenara, g-ni-shitagatte, g-no-darou-ka, g-no-dewa-nai-ka, g-ryou-wa, g-tatoe-temo, g-tatte, g-wa-betsu-to-shite, g-yori-mushiro, g-you-to-shinai, g-zo (and any Month 6 slot that moves).

## Open points for the build plans
- 鈴木さん's exam date (Sat 19 June) and the go-live (Fri 25 June) are this outline's calls; the plan checks canon for anything that fixes them differently.
- 藤井さん's probation result and 本配属 (1 July), the 花火大会 date and the お盆 新幹線 booking are Month 7 carry-overs.
- The planetarium (day 181) is a new place for every profile; if 美和さん's lesson canon (day 175) makes her unavailable that Saturday, others go with 藤井さん.
