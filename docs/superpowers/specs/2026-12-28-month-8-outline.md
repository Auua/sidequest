# sidequest — Month 8 outline (days 246–280)

Status: draft (2026-12-28). Continues `2026-12-27-month-7-outline.md` with the same rules: rhythm B (weekdays 2–3 quests, weekends 3), a daily news item written for the game, bedtime review every night, romance `f-m` only. Day N's date = 29 November 2026 + N: day 246 = Mon 2 August 2027 … day 280 = Sun 5 September 2027.

## Intent

After Month 7, the vault (`vault-suggest --jlpt N3`, 2026-12-28) has no shaky or learning point below three quests and no N5/N4 point below three. What is left are **66 new N3 points in exactly two quests** (the "Left for Month 8" list, first taught days 44–231).

Month 8 is the **fourth consolidation month**: each of the 66 gets a third quest, two per day on days 246–278, with the Month 5–7 rule (`teach: { grammar: [g-id] }` on a node every profile sees, the existing `g-*.yaml` note, no new notes). Days 279–280 are spare slots for any target that moves.

The story is high summer, from the eve of お盆 to the start of September:
- **Work:** 森課長 reads the proposal; the last days before お盆 and the out-of-office mail; back to work; 大川商事's answer on phase 3 at the end of August and the first meeting about it.
- **お盆 at the 実家 (Fri 13 – Mon 16 Aug):** the 迎え火, the 墓参り, 陽太くん's 自由研究 in the 田んぼ or the river, 終戦の日 and おばあちゃん's memories, the 送り火, the train back.
- **Late summer in town:** souvenirs for the neighbours, a day at the sea, a 台風, 蓮くん's tomatoes, 防災の日 on 1 Sep.
- **f-m:** LINEs with ハルト during お盆, his souvenir from 若葉台, a day at the sea (Sat 21 Aug), and the first talk of autumn plans.

## Goals
- **Homes for 66 targets**, each listed once below (third quest).
- **Re-run `vault-suggest` at each build.** A point Anna has since marked known gives its slot to a weaker one; record swaps in the plan.
- **Three new away places:** `jikka-fields` (実家の近くの田んぼと小川, days 258–259), `bodaiji` (実家の近くのお寺, for the 墓参り), `beach` (かもめ浜, day 265). Backdrops with `npm run gen-backdrops`. Everything else uses existing places (`jikka`, `jikka-shop`, `shinkansen`, `showroom`, `station-shops`, `depato`, `izakaya`, `riverside`, `library`, town buildings).
- **No new characters.** 林さん may send one LINE or mail (she has gone back to university).
- Keep every arc moving (carry-over ≥ 30% per week).

## Non-goals and anti-goals
Same as Months 1–7:
- News stays fictional (no real typhoon names, teams or companies).
- A target that doesn't fit its scene moves to another day (or to 279–280) rather than being forced in.
- 終戦の日 stays personal and quiet (おばあちゃん's childhood memory of the summer); no politics.
- Romance stays `f-m`; other profiles get the same day with 藤井さん, 美和さん or 田中先輩.

## Arcs
- **大川商事 phase 3:**
  - 森課長 reads the proposal the week of 2 Aug (canon 241);
  - their お盆 holiday from the 13th;
  - the answer at the end of August (Fri 27 Aug): approved, with one change (the build 39 plan decides it; nothing about money changes);
  - the first phase-3 meeting at the showroom on Thu 2 Sep.
- **The team:**
  - 高橋さん fixes the 手順書 with 林さん's note on the button size (week 36);
  - 林さん's thank-you mail from 台中 (week 36);
  - everyone's お盆 plans and the out-of-office mail (week 37): 高橋さん to 大阪, 藤井さん to 仙台, 鈴木さん stays;
  - back after お盆: souvenirs on the desks (week 38);
  - 藤井さん's October exam study with 鈴木さん (weeks 38–40).
- **お盆 (week 37–38):**
  - the 新幹線 (九時十二分発 → 十二時二十二分着, 7号車12番C; 父 at the 改札);
  - the 迎え火 at the 実家 and the sweet for おばあちゃん (`obon_sweet`);
  - the 墓参り at the お寺 with 健太さん's family;
  - 陽太くん's 自由研究 (`yota_research`: the 田んぼ with nets and a bucket, or the river with three bottles), the old 長靴;
  - 終戦の日: おばあちゃん's memory;
  - the 送り火 and the train back on Mon 16 Aug.
- **Late summer in town:**
  - 二の丑 (news 246);
  - souvenirs for 佐藤さん, 中島さん and 蓮くん, 藤井さん (week 38);
  - 蓮くん's ミニトマト: the second red one for the player (week 38);
  - a day at かもめ浜 (Sat 21 Aug);
  - a 台風 and getting ready with 佐藤さん (week 39);
  - 山口さん and the library's 読書感想文 deadline (week 39);
  - 防災の日 on Wed 1 Sep (week 40).
- **Family:**
  - 母's calls (before and after お盆);
  - 陽太くん's finished 自由研究 by video call (week 39);
  - おばあちゃん's calendar.
- **f-m:**
  - ハルト at 若葉台 on the 13th for the 墓参り (canon 243), LINEs during お盆;
  - his souvenir from 若葉台 (week 38);
  - the sea at かもめ浜 on Sat 21 Aug;
  - the first talk of autumn (the 十五夜 on Wed 15 Sep).
  - Other profiles: 藤井さん and 美和さん at the sea; 田中先輩's LINE from 横浜.

## Calendar

Types: **C** choices, **T** typed, **D** document, **P** phone/LINE. *(away)* = backdrop scene. The quest lists are a guide; each build plan fixes them.

### Week 36 — 2–8 August: before お盆

| Day | Date | News | Quests | Bring back |
|---|---|---|---|---|
| 246 | Mon 2 Aug | 二の丑、うなぎ店に列 | `day246-mori-reading` office 昼: 松田さん's mail, 森課長 has started reading (C) · `day246-unagi-line` home 夜: the second 丑の日 (C) | g-ni-yoru-to · g-wake-da |
| 247 | Tue 3 Aug | 夏休みの子ども向け講座 | `day247-manual-fix` office 昼: 高橋さん and the 手順書, 林さん's button note (C) · `day247-lin-mail` office 夕方: 林さん's thank-you mail (D) | g-te-hoshii · g-naosu |
| 248 | Wed 4 Aug | 高校野球の県大会、決勝 | `day248-fujii-goal` office 昼: 藤井さん on her exam (C) · `day248-konbini` konbini 夜 (C T) | g-ni-totte · g-to-shite |
| 249 | Thu 5 Aug | 猛暑日、今年最多 | `day249-heat-office` office 昼 (C) · `day249-sato-water` home 夕方: 佐藤さん and the plants (C) | g-ippou-da · g-sono-tame-ni |
| 250 | Fri 6 Aug | 立秋前に「残暑見舞い」 | `day250-study-plan` office 夕方: 鈴木さん's plan for 藤井さん (C) · `day250-haruto-line` / `day250-tanaka-line` home 夜 (P) | g-tame-ni-wa · g-shika-nai |
| 251 | Sat 7 Aug | お盆の花、値上がり | `day251-clean` home 昼: cleaning before the trip (C) · `day251-packing` home 夜 (C T) | g-darake · g-komu |
| 252 | Sun 8 Aug | 立秋、暑さは続く | `day252-gifts` station-shops *(away)* 昼: the last gifts (C T) · `day252-mama-call` home 夜 (P) | g-kirenai · g-tara-dou |

### Week 37 — 9–15 August: お盆

| Day | Date | News | Quests | Bring back |
|---|---|---|---|---|
| 253 | Mon 9 Aug | 帰省ラッシュ、あさってから | `day253-out-of-office` office 昼: the out-of-office mail (D) · `day253-handover` office 夕方 (C) | g-te-kara-de-nai-to · g-ba-yokatta |
| 254 | Tue 10 Aug | 夕立に注意 | `day254-rules` office 昼: the holiday rules (C) · `day254-last-day` office 夕方: everyone's お盆 (C) | g-zu-ni · g-koto-meirei |
| 255 | Wed 11 Aug | 山の日 | `day255-yamanohi` riverside *(away)* 昼 (C) · `day255-souvenir-list` home 夜 (C) | g-de-yuumei · g-muki |
| 256 | Thu 12 Aug | 新幹線、指定席は満席に | `day256-sato-plants` home 夕方: who waters what (C) · `day256-ready` home 夜 (C) | g-nai-uchi-ni · g-wa-mochiron |
| 257 | Fri 13 Aug | 帰省ラッシュ、ピーク | `day257-train` shinkansen *(away)* 朝 (C T) · `day257-mukaebi` jikka *(away)* 夜: the 迎え火 and おばあちゃん (C) | g-tagaru · g-ta-noun |
| 258 | Sat 14 Aug | お盆の花火、各地で | `day258-yota-research` jikka-fields *(away)* 朝 (C T) · `day258-ohakamairi` bodaiji *(away)* 昼 (C) · f-m: `day258-haruto-line` (P) | g-te-goran · g-te-iru-keireki |
| 259 | Sun 15 Aug | 終戦の日 | `day259-kurogoma` jikka-shop *(away)* 昼 (C) · `day259-grandma-summer` jikka *(away)* 夜: おばあちゃん's memory (C) | g-tate · g-hodo-wa-nai |

### Week 38 — 16–22 August: back in town

| Day | Date | News | Quests | Bring back |
|---|---|---|---|---|
| 260 | Mon 16 Aug | Uターンラッシュ | `day260-okuribi` jikka *(away)* 朝 (C) · `day260-train-back` shinkansen *(away)* 昼 (C) | g-fukugou-doushi · g-nagara-gyakusetsu |
| 261 | Tue 17 Aug | 残暑、まだ続く | `day261-back-to-work` office 昼 (C) · `day261-neighbours` home 夕方: souvenirs for 佐藤さん and 中島さん (C) | g-chau-toku-teru · g-ni-nareru |
| 262 | Wed 18 Aug | 市内の小学校でプール開放 | `day262-desk-gifts` office 昼: everyone's souvenirs (C) · `day262-fujii-sendai` office 夕方 (C) | g-o-desu · g-mashite |
| 263 | Thu 19 Aug | 夏バテに注意 | `day263-natsubate` office 昼 (C) · `day263-ren-tomato` home 夕方: the second red one (C) | g-te-bakari-iru · g-temo-shouganai |
| 264 | Fri 20 Aug | かもめ浜、遊泳は日曜まで | `day264-sea-plan` office 夕方 (C) · `day264-haruto-souvenir` (f-m) / `day264-miwa-line` (others) home 夜 (P) | g-dake-de-naku · g-you-ni-iu |
| 265 | Sat 21 Aug | 海の事故に注意 | `day265-beach` beach *(away)* 昼 (C T) · `day265-beach-evening` beach *(away)* 夕方 (C) | g-tokoroga · g-ppoi |
| 266 | Sun 22 Aug | 夏休み、残り一週間 | `day266-laundry` coin-laundry 昼 (C) · `day266-mama-call` home 夜 (P) | g-ni-yotte-chigau · g-ryou-wa |

### Week 39 — 23–29 August: the 台風 and the answer

| Day | Date | News | Quests | Bring back |
|---|---|---|---|---|
| 267 | Mon 23 Aug | 台風十一号、発生 | `day267-exam-forms` office 昼: 藤井さん's application (C) · `day267-sato-typhoon` home 夕方 (C) | g-totemo-nai · g-betsuni-nai |
| 268 | Tue 24 Aug | 台風、あさって接近 | `day268-typhoon-prep` super 夕方 (C T) · `day268-yamaguchi` home 夜: the 読書感想文 (C) | g-n-ja-nai · g-ta-tokoro-ni |
| 269 | Wed 25 Aug | 台風接近、電車は計画運休 | `day269-remote` home 昼: working from home (D) · `day269-storm-night` home 夜 (C) | g-no-da · g-kesshite-nai |
| 270 | Thu 26 Aug | 台風一過 | `day270-after-storm` home 朝: the balcony and 佐藤さん (C) · `day270-yota-video` home 夜: the finished 自由研究 (P) | g-koto-wa-nai · g-you-to-suru |
| 271 | Fri 27 Aug | 宿題、駆け込み | `day271-answer` office 昼: 大川商事's answer (C) · `day271-maruya` izakaya *(away)* 夜 (C) | g-kekka · g-ni-hanshite |
| 272 | Sat 28 Aug | 商店街の「夏の終わりセール」 | `day272-sale` station-shops *(away)* 昼 (C T) · `day272-haruto-autumn` (f-m) / `day272-fujii-autumn` (others) 夜 (C) | g-you-na-ki-ga-suru · g-nanka-nante |
| 273 | Sun 29 Aug | 夏休み最後の日曜日 | `day273-library` library *(away)* 昼 (C) · `day273-diary` home 夜 (D) | g-n-datte · g-renyou-chuushi |

### Week 40 — 30 August – 5 September: September

| Day | Date | News | Quests | Bring back |
|---|---|---|---|---|
| 274 | Mon 30 Aug | 二百十日 | `day274-phase3-plan` office 昼: getting ready for Thursday (C) · `day274-buchou-away` office 夕方: the player in 部長's place (C) | g-ni-kawatte · g-ba-ii |
| 275 | Tue 31 Aug | 宿題、最後の日 | `day275-ren-holidays` home 夕方: 蓮くん's last 保育園 summer day (C) · `day275-fujii-mock` office 昼 (C) | g-nai-koto-wa-nai · g-gatai |
| 276 | Wed 1 Sep | 防災の日 | `day276-bousai` office 昼: the drill (C) · `day276-emergency-bag` home 夜 (C T) | g-te-wa-ikenai-kara · g-ru-ni-wa |
| 277 | Thu 2 Sep | 新学期、始まる | `day277-showroom` showroom *(away)* 昼: the first phase-3 meeting (C) · `day277-reflection` office 夕方 (C) | g-kuse-ni · g-no-dewa-nai-darou |
| 278 | Fri 3 Sep | 秋の味覚、店頭に | `day278-friday` office 夕方 (C) · `day278-haruto-line` / `day278-tanaka-line` home 夜 (P) | g-you-to-shinai · g-to-mieru |
| 279 | Sat 4 Sep | 十五夜の団子、予約始まる | `day279-sato-tsukimi` home 昼 (C) · `day279-depato` depato *(away)* 夕方 (C T) | spare |
| 280 | Sun 5 Sep | 秋の気配 | `day280-august-page` home 昼 (D) · `day280-mama-call` home 夜 (P) | spare |

**Count:** about 75 quests over 35 days, plus 35 news items. 66 reinforcement slots (all N3, third quest), two per day on days 246–278; days 279–280 take any target that moves.

## Open points for the build plans
- **Dates:** 立秋 2027 is Sun 8 Aug (国立天文台 暦要項; checked 2027-01-01). Check 山の日 (Wed 11 Aug), 二の丑 (Mon 2 Aug, canon 234) and 十五夜 2027 before writing the news.
- **The 実家 slots** (days 257–260) are no-walk `location: away` slots as in Golden Week (days 153–157); the review slot is `away: jikka` too.
- **大川商事's answer (271):** approved; the build 39 plan picks the one change. Costs stay as sent (開発費 二百八十万円, 保守 月三万円).
- **The sea:** f-m with ハルト; others with 藤井さん and 美和さん. 遊泳 rules from news 264–265.
- **Typhoon:** fictional number (十一号); no one is hurt; trains stop on the 25th, so the player works from home.
