# sidequest — Month 1 outline (days 4–35)

Status: draft for Anna's review (2026-12-02). An outline only: nothing here is built yet. Each week becomes its own plan and build later, like Stage 2.

## Intent

Days 1–3 exist. This outline plans the rest of the first in-game month, from Thursday 3 December to Sunday 3 January, so that Anna can see what each day holds before any of it is written. It ends at New Year (お正月): the work year closes, she travels home (帰省, already planned on Day 3 for the 29th), and the month ends back in town.

## Decided (Anna, 2026-12-02)
- **Rhythm B:** weekdays carry 2–3 quests (a work scene plus one everyday scene), weekends and events carry 3–5 bigger scenes. Bedtime review every night. About 70–80 quests in total.
- **A daily news item, written for the game:** realistic, mostly ordinary, sometimes serious (a break-in, a small earthquake), sometimes good news. Not taken from NHK or any real source.
- **Format A:** one calendar document (this one); no day files or quest stubs until a week is built.

## Goals
- A month that feels like a real December in a Japanese town: work deadlines, year-end parties, cold and illness, Christmas, the trip home, New Year.
- Every arc keeps moving: work, romance, neighbourhood, family, health (brought in now, saved from Stage 2), news.
- Spaced repetition gets daily use: each day reuses words and grammar from earlier days (vocab-report target stays ≥ 30%).
- Anna's vault grammar marked shaky or learning gets used: every shaky/learning N5–N4 point that no quest uses yet is placed below at least once.

## Non-goals
- Building anything now (no code, no YAML).
- Other profiles' romance (still `f-m` only).
- Real news text, scraping, or embedding.
- Exact wording of any line — that is written per quest when a week is built.

## Anti-goals
- A month of identical days. The rhythm and the events must make days feel different.
- Story tied to real events or real people. News stays fictional and set in the game's town.
- Disaster drama: the earthquake is small (震度3), no damage; serious news stays calm and short.
- Textbook scenes: MnN grammar is the target, the scene is real life (same rule as Stage 2).

## Approaches considered (format of the outline)
- **A. One month calendar document — CHOSEN (Anna).** Per day: date, news, slots (quest, place, time, scene, type), target grammar, carry-over. Built later week by week.
- B. Calendar plus placeholder day files: makes slot order real early, but empty quests break validation and every reorder touches two places.
- C. Arcs only, no day-by-day plan: flexible, but doesn't show what a day looks like or whether a week is too heavy.

## Calendar

Day N's date = 29 November + N. Types: **C** choices, **T** typed, **D** reading a document, **P** phone/LINE, **B** body map. Grammar names are the vault's own notes (by their Japanese pattern). Target grammar from day 15 on follows `2026-12-19-grammar-coverage-map.md`: **bold** = a new target (the point's first planned day, at most three a day), plain = review of a point introduced earlier. "News" is the morning article (see the News screen section); its words can feed the day's quests.

### Week 1 — 3–6 December: settling in, the aquarium date

| Day | Date | News | Quests (place · time · scene · type) | Target grammar | Carry-over |
|---|---|---|---|---|---|
| 4 | Thu 3 Dec | 寒波 — a cold snap this weekend | `day4-ticket-split` office 昼: start the split ticket from the estimate, 田中先輩 checks progress (C T) · `day4-konbini-oden` konbini 夕方: おでん and hot drinks, 寒くなりましたね (T) | V1てから、V2 · い-adj（～く）／な-adj・N（～に）なります | 見積もり, 工数, チケット (day 3); konbini phrases (day 1) |
| 5 | Fri 4 Dec | 空き巣 — a break-in in the next block | `day5-sato-burglary` home 朝: 佐藤さん talks about the break-in, locking up (C) · `day5-bonenkai-signup` office 昼: 忘年会 sign-up, 部長 said…, passing a message on (C T) · `day5-aquarium-plan` home 夜: LINE with ハルト, how to get there tomorrow (P) | N1（人）はN2（人）にN3をV受身形 (財布を盗まれた) · …と言っていました／…と伝える · N（場所）へ／N（乗り物）で／N（人）と · どうやって／どのN | 鍵, お互い様 (days 2–3); `aquarium_date`, `weekend_busy` (day 1) |
| 6 | Sat 5 Dec | パンダの赤ちゃん — panda cub at the zoo (good news) | `day6-train` station 朝: tickets, transfers, a delay announcement (D T) · `day6-aquarium` aquarium 昼: the date — what can you see, which is your favourite (C T) · `day6-aquarium-dinner` famires 夜: short dinner, plans (C) | Nが見えます／Nが聞こえます · N［の中］で［疑問詞］がいちばんadjですか · 関係節 · V辞書形／Nの＋途中で | ファミレス ordering (day 3); `date_place` |
| 7 | Sun 6 Dec | イルミネーション点灯 — the station illuminations are lit (good news) | `day7-100yen` 100円ショップ 昼: hunting for kitchen things, 〜用 (C T) · `day7-nikujaga` home 夕方: cooking 肉じゃが for ハルト as promised (C T D) · `day7-mama-line` home 夜: family LINE, 母 checks on her (P) | V辞書形/Vた形/Nの＋とおりに · V(ます-vartalo)ながら | `promised_to_cook`, `nikujaga_salty` (day 1); recipe verbs (day 1 cooking) |

*(My call)* Branches from Day 1:
- `aquarium_date` not set → day 6's date is the zoo (same slots, different scene).
- `aquarium_date` and `weekend_busy` → ハルト already said 来週末 on Day 2, so day 6 is a trip to the zoo to see the panda cub (the day-6 news) and the aquarium moves to **day 14 (Sun 13 Dec)**, replacing `day14-clothes` on that path (canon: on the clothes path the coat is bought on day 14; day 20's shopping is the Christmas present, day20-gift). Day 5's LINE plans whichever comes first.
- `promised_to_cook` not set → day 7 is cooking 肉じゃが for herself and inviting ハルト next time (same grammar).

### Week 2 — 7–13 December: a release, a new junior, a cold

| Day | Date | News | Quests | Target grammar | Carry-over |
|---|---|---|---|---|---|
| 8 | Mon 7 Dec | 地震 — a 震度3 quake early morning, no damage | `day8-earthquake` home 朝: the shake, checking on 山口さん downstairs, the emergency kit (C D) · `day8-release` office 昼: Monday's release, staging check, deploy (C T) | Vないでください (エレベーターを使わないでください) · 自動詞（Nが V）・他動詞（Nを V） · もうVました／まだです | 山口さん (day 3); リリース, ステージング (day 3); Vておく (day 3) |
| 9 | Tue 8 Dec | 物価 — winter prices go up | `day9-kohai-intro` office 朝: a new junior (後輩) joins, self-introductions (C T) · `day9-post-office` post office 夕方: sending a year-end gift, the form (D T) | 〜と書いてあります・〜という意味です · Nが好きです／上手です／わかります／あります | 部長, 田中先輩 relationships |
| 10 | Wed 9 Dec | インフルエンザ — flu season starts early | `day10-pair` office 昼: pair programming with the junior (C T) · `day10-sore-throat` home 夜: a sore throat; ハルト on LINE (P) | Vてあげます／Vてもらいます／Vてくれます · Vて／Vないで（tapa, keino） | the junior (day 9) |
| 11 | Thu 10 Dec | (no news — she stays in bed; the phone shows yesterday's) | `day11-call-in-sick` home 朝: calling 部長 to take the day off (T) · `day11-clinic` clinic 昼: 問診票, describing symptoms (D B T) · `day11-pharmacy` pharmacy 昼: how to take the medicine (D T) | Vなければなりません · V／adjとき · 疑問詞＋Vたらいいですか | 熱, 体 words (new health arc); `buchou` |
| 12 | Fri 11 Dec | 宝くじ — year-end lottery goes on sale | `day12-sato-soup` home 昼: 佐藤さん brings soup (C) · `day12-slack` home 夕方: Slack message to 部長 about coming back on Monday (D T) | くれます · ご～いただく · V(た形/ない形)ほうがいいです | お互い様 (day 2); `sato` relationship |
| 13 | Sat 12 Dec | 初雪 — first snow in the city | `day13-konbini-bills` konbini 昼: paying a bill at the counter (D T) · `day13-cafe` station cafe 昼: ordering on her own, reading the menu (D T) · `day13-recovered` home 夜: LINE ハルト, feeling better (P) | V(potentiaali/普通形)ようになります (食べられるようになった) · 普通形の疑問文と助詞の省略 | konbini (days 1, 4) |
| 14 | Sun 13 Dec | 駅伝 — the city relay race (neutral) | `day14-water-heater` home 朝: no hot water, calling the property manager (C T) · `day14-clothes` shop 昼: a warm coat, trying it on (C T) · `day14-sato-snow` home 夕方: clearing the snow at the entrance with 佐藤さん (C) | 自動詞＋ている (お湯が出ない／壊れている) · 他動詞Vて-form あります · 普通形し、普通形し | 〜てしまう (day 2); すぎる |

### Week 3 — 14–20 December: an incident, the year-end party

| Day | Date | News | Quests | Target grammar | Carry-over |
|---|---|---|---|---|---|
| 15 | Mon 14 Dec | 交通事故 — a crash on the main road, drivers urged to slow down | `day15-incident` office 朝: production incident, finding the cause (C T D) · `day15-report` office 夕方: the incident report (D T) | **N（物・事）が／はV受身形 (データが消された)** · **普通形かどうか** · **…のは N です** | リリース (day 8); 田中先輩, the junior |
| 16 | Tue 15 Dec | 忘年会シーズン — year-end parties, train safety at night | `day16-speech-ask` office 昼: 部長 asks her to give the toast at the 忘年会 (C) · `day16-family-tickets` home 夜: family LINE — did you buy the train ticket? (P) | **V(辞書形/ない形)ようにしています** · **普通形＋んですが、～** · **まだVていません** | 〜とく, 切符, 新幹線 (day 3 family) |
| 17 | Wed 16 Dec | 地元のパン屋 — a local bakery wins a prize (good news) | `day17-kohai-mistake` office 昼: the junior's mistake, advising gently (C T) · `day17-bakery` bakery 夕方: the prize-winning bread, what's in it (C T) | **Vても／もし～たら／いくら～ても** · **N(raaka-aine)から作られます／造られます** · **〜によって** | the junior (week 2); news words |
| 18 | Thu 17 Dec | 寒波 — another cold spell | `day18-birthday` office 昼: a coworker's birthday, who gave what (C D) · `day18-toast-practice` home 夜: practising the toast (T) | **N（人）にあげます／もらいます** · **N（行事・機会）に＋V（あげる・くれる・もらう）** · **S1が、S2** · 普通形と思います | the toast (day 16) |
| 19 | Fri 18 Dec | 忘年会 — the busiest party night of the year | `day19-bonenkai` izakaya 夜: the party — 乾杯, the toast, pouring drinks, 無礼講 trap (C T) · `day19-after` home 夜: LINE ハルト after the party (P) | **普通形でしょう（↘）** · **とても／あまり** · **普通形でしょう？** | toast (days 16, 18); `buchou`, `tanaka` |
| 20 | Sat 19 Dec | クリスマスマーケット — a market opens in the park (good news) | `day20-gift` station shops 昼: choosing a Christmas present for ハルト (C T) · `day20-market` park 夕方: the Christmas market from the news (C T) · `day20-nengajo` home 夜: writing 年賀状 (D T) | **Vば〜ほど** · **N(音・におい・味・声・気)＋がする** · **…たら、…た** | 〜と書いてあります (week 2) |

### Week 4 — 21–28 December: Christmas, cleaning, the last work day

| Day | Date | News | Quests | Target grammar | Carry-over |
|---|---|---|---|---|---|
| 21 | Sun 20 Dec | ボランティア — volunteers clean the riverbank (good news) | `day21-osoji-plan` home 昼: planning the 大掃除, what to buy (C T) · `day21-supermarket` super 夕方: cleaning things and food for the week (T) · `day21-haruto-call` home 夜: phone call with ハルト, Christmas plans (P) | **Nが必要だ・Nが要る** · **Nはどこですか／どちらですか** · **V(意向形)と思っています** · 他動詞Vて-form あります | counters (day 1); ゴミの日 (day 1) |
| 22 | Mon 21 Dec | 帰省ラッシュ予想 — trains will be crowded from the 26th | `day22-handover` office 昼: year-end handover, what's done and not (C T) · `day22-mama-call` home 夜: phone call with 母 about おせち (C) | **まだ＋肯定形（まだVています・まだadj）** · **Vなくてはならない／Vなくてはいけない** · **～と** | まだ／もう (week 2); 母 (day 3) |
| 23 | Tue 22 Dec | 冬至 — the winter solstice, ゆず湯 | `day23-yuzu` super 夕方: ゆず and かぼちゃ for 冬至 (C T) · `day23-sento` 銭湯 夜: ゆず湯 at the public bath, bath rules (D C) | **Nを［määrä］ください** · **～たら** · **～なら** | `sato` (she recommends the 銭湯) |
| 24 | Wed 23 Dec | イルミネーション — record visitors at the station lights | `day24-standup` office 朝: last stand-up before Christmas (C) · `day24-plan` home 夜: LINE with ハルト, tomorrow's plan (P) | **「S」と言います／普通形と言いました** · **～ば** · **どこか／なにか** | 朝会 (day 1) |
| 25 | Thu 24 Dec | クリスマスイブ | `day25-leave-on-time` office 夕方: leaving on time, お先に失礼します with a reason (C T) · `day25-christmas` restaurant 夜: Christmas Eve dinner, exchanging gifts (C T) | **V(て-muoto)＋すみません／ごめんなさい** · **Vてくる／Vていく（suunta）** · **V(て-muoto)＋よかった** · Vてあげます／Vてもらいます／Vてくれます | お先に失礼します (day 2); the gift (day 20) |
| 26 | Fri 25 Dec | 病院のサンタ — Santa visits a children's ward (good news) | `day26-bug` office 昼: a small bug before the holiday (C T) · `day26-thanks` home 夜: LINE ハルト, thanks for last night and the present (P) | **V(て-muoto)＋いた／いました** · **V辞書形のに** · **V(potentiaali/ei-tahdonalainen)ように** · 自動詞＋ている | the incident (day 15) |
| 27 | Sat 26 Dec | 大雪注意 — heavy snow warning for the north | `day27-osoji` home 昼: the big cleaning — 燃えないゴミ, recycling day (C T D) · `day27-haruto-lunch` famires 昼: a quick lunch break from cleaning with ハルト (C) · `day27-sato-mochi` home 夕方: 佐藤さん's rice-cake (お餅) (C) | **い-adj（～く）／な-adj・N（～に）します** · **Nが（Nは）ありました（発見）** · **Nにします** · 自動詞・他動詞 (片付く／片付ける) · い-adj（～くて）／な-adj・N（～で） | ゴミの分別 (day 1); `sato` |
| 28 | Sun 27 Dec | 帰省ラッシュ始まる — the rush begins | `day28-sato-away` home 朝: telling 佐藤さん she'll be away, parcels while she's gone (C) · `day28-packing` home 昼: packing, the weather forecast (D C) · `day28-mama-line` home 夜: family LINE, arrival time (P) | **どのくらい／どのぐらい** · **きっと／たぶん／もしかしたら** · **いつ** · 普通形でしょう（↘） · もし～たら | 新幹線, 切符 (days 3, 16); `sato_keeps_parcels` (day 2) |
| 29 | Mon 28 Dec | 仕事納め — the last work day for many companies | `day29-shigoto-osame` office 昼: the last day — 一年間お世話になりました, 良いお年を (C T) | **お／ご＋V(ます-vartalo)／Nする＋ください** · **ご＋漢語（名詞・な-adj）** · **ございます／でございます／よろしいでしょうか** · ご～いただく · …と言っていました | everyone at work (all weeks) |

### Week 5 — 29 December–3 January: going home, New Year

Away from the town: these days need the 実家 setting (see Needs).

| Day | Date | News | Quests | Target grammar | Carry-over |
|---|---|---|---|---|---|
| 30 | Tue 29 Dec | 帰省ラッシュのピーク | `day30-shinkansen` station 朝: the 新幹線 — platform, car number, 駅弁 (D T) · `day30-arrival` 実家 夕方: ただいま／おかえり, お土産 (C) | **Nに入ります・乗ります／Nを出ます・降ります** · **期間に回数 (年に二回帰る)** · **今何時ですか／N（場所）は今何時ですか** · V辞書形／Nの＋途中で | 29日 return (day 3 family) |
| 31 | Wed 30 Dec | 年末の買い出し — shops busy before New Year | `day31-kaidashi` 実家 town shop 昼: shopping with 母 for おせち (T) · `day31-obaachan` 実家 夜: helping おばあちゃん with her smartphone (C T) | **Määrä＋も** · **V(ます-vartalo)＋方** · **疑問詞＋V（ば形）＋いいですか** · 疑問詞＋Vたらいいですか · V(potentiaali/普通形)ようになります · Vて／Vないで（keino） | 〜とく (day 3) |
| 32 | Thu 31 Dec | 大晦日 | `day32-toshikoshi` 実家 夜: 年越しそば with the family, cooking with 母 (C T) · `day32-yoi-otoshi` 実家 夜: LINE ハルト, 良いお年を (P) | **V(ます-vartalo)＋なさい** · **知っています／知りません** · **Sなあ（な）** · V(ます-vartalo)ながら · V辞書形/Vた形/Nの＋とおりに | recipe verbs (days 1, 7) |
| 33 | Fri 1 Jan | 初日の出 — clear skies for the first sunrise (good news) | `day33-osechi` 実家 朝: あけましておめでとう, what each おせち dish means, a cousin's child and お年玉 (C T) · `day33-hatsumode` shrine 昼: 初詣 — the purification rules, おみくじ (D C) · `day33-akeome` 実家 夜: New Year call with ハルト (P) | **Nも** · **名前＋ちゃん／くん** · **Nは～と読みます／～と書きます** · 〜という意味です · N（人）にあげます／もらいます · 普通形でしょう | お年玉, いとこ (family arc) |
| 34 | Sat 2 Jan | 駅伝 — the university relay race (neutral) | `day34-cousin` 実家 昼: a cousin asks about job hunting (C T) · `day34-hatsuuri` 実家 town shop 昼: the New Year sale (初売り) and 福袋 (C T) · `day34-nengajo-replies` 実家 夜: reading the 年賀状 that arrived (D) | **V(辞書形)＋必要がある／必要はない** · **Vて-form みます** · **Nでも** · V(た形/ない形)ほうがいいです · Vば〜ほど · 関係節 | 年賀状 (day 20) |
| 35 | Sun 3 Jan | Uターンラッシュ — the return rush | `day35-goodbye` 実家 朝: leaving, 母がよろしく (C) · `day35-back` home 夕方: back in town, 佐藤さん's New Year greeting, a souvenir (つまらないものですが) (C T) | **そうですか（↘）** · **そうですね** · **Vて-form 来ます** · 普通形と思います · …と言っていました | uchi/soto (day 3); `sato`; the month ends |

**Count:** 75 quests over 32 days (weekdays 1–3, weekends and holidays 3), plus 32 news items. Day 29 (仕事納め) is a single long quest.

## Arcs across the month
- **Work:** the split ticket (4) → release (8) → a new junior (9–10, 17) → sick days and coming back (11–12) → production incident (15) → toast request and 忘年会 (16, 18, 19) → handover and 仕事納め (22, 29). Relationships: `tanaka`, `buchou`, and a new one for the junior.
- **Romance (`f-m`):** aquarium date (5–6, branches on `aquarium_date`) → cooking 肉じゃが (7) → he worries when she's ill (10, 13) → present (20) → Christmas Eve (24–25) → 良いお年を (32).
- **Neighbourhood:** the break-in (5) → the earthquake and 山口さん (8) → soup when she's sick (12) → 銭湯 tip (23) → お餅 (27) → New Year greeting (35).
- **Health:** sore throat (10) → calling in sick, clinic, pharmacy (11) → recovery (12–13). Uses the body map (B).
- **Family:** tickets (16) → おせち call (22) → arrival time (28) → the whole of week 5.
- **News:** one item a day, linked to a quest where it fits (break-in → 佐藤さん, earthquake → emergency kit, bakery prize → the bakery, the rush → 新幹線).

## Grammar coverage
Superseded by `2026-12-19-grammar-coverage-map.md` (Build 3): every N5–N3 vault point marked shaky, learning or new that no quest uses yet has one planned day in Months 1–4, at most three new targets a day. The build of each week still re-runs `npm run vault-suggest` first: Anna's statuses will have moved by then, and points she has marked known can give their slot to a weaker one.

## News screen (feature, designed later)
- **When:** each morning before the first slot, the phone shows 今日のニュース. Optional to read; skipping doesn't block the day.
- **Screen:** the article on the left in short, plain news style (like easy news) with furigana and tappable words; a notes column on the right where tapped words collect with reading and meaning. Picking a word adds a review card and counts for the vault export, like any taught word.
- **Content:** written for the game, set in the game's town, realistic. Mostly everyday; some serious (calm and short); some good news. One item per day, 3–6 sentences. Each item has a headline, the article, and a short English summary for the hint.
- **Difficulty:** week 1 very easy (short sentences, news basics: 〜によると, 〜そうです); by week 4 ordinary news vocabulary (事故, 被害, 警察, 予想).
- **Links:** a quest can mention the day's news; news words count as carry-over.

## Calendar and flags *(my calls)*
- Day files gain a `date` field (`2026-12-03`); the outline's rule (29 Nov + N) becomes data, and the news is looked up by day.
- **Return date:** Day 3's family chat lets her say 28, 29, 30 or 31 Dec (or New Year) but records nothing. The week-1 build adds a `return_day` flag to `day3-family-line` (a small content edit to a built quest). Week 5 is written for the 29th; a later answer moves the 新幹線 + arrival scenes to that day and the days before it become light town days (packing, last errands). New Year answers are treated as the 31st.
- **山口さん** (the downstairs neighbour, a walk-on label on Day 3) becomes a character id `yamaguchi` with a relationship, since days 8 and 35 bring her back.
- **The junior (後輩):** a named colleague the player calls 〇〇さん (the company norm); the name is chosen in the week-2 build.
- `vocab-report`'s ≥ 30% carry-over is checked per week at that week's closing check, like Stage 2; a week that introduces many new places may dip, and the closing check either adds reuse or records why.

## Away-from-town scenes *(my call, needed by week 1)*
- The **station (駅)** is a building on the town map, walkable like the others.
- Places outside the town (aquarium, the Christmas restaurant, the station shops, a cafe, the 実家 and its town, the shrine) are **scenes without walking**: from the station (or as the next slot after it), the game shows a still backdrop for the place and the quest runs in the dialogue box as usual. The HUD shows the place name. No new Phaser map is needed for week 1.
- The 実家 week uses the same backdrop scenes; a walkable second map stays a possible later upgrade.

## News *(my calls)*
- Content: one file per day (`content/news/dayN.yaml`: headline, article text, English summary, `source: authored`, `review` status), compiled and validated like quests (same tokenizer, readings, senses).
- Flow: the news is offered when the day starts (a 今日のニュース card on the phone); reading it is optional and never blocks a slot. Day 11 has none (she's in bed), so the card isn't shown.
- Picked words become review cards like tapped words, with the article sentence as the example, and count toward carry-over for later days.
- Each item goes through the same Gemini check and decisions as quests.

## Needs (decided when each week is built)
- **News screen** (week 1): a new presentation and a news content type, compiled and validated like quests.
- **New places in town:** station (駅), clinic + pharmacy, izakaya, bakery, post office, a small shop (100円ショップ / clothes), 銭湯. The 30×20 map is nearly full: either grow the map or make the station a hub for scenes away from the map (aquarium, Christmas restaurant, shopping).
- **The 実家 (week 5):** a second small map, or the same station-hub approach.
- **New characters:** the junior (後輩), おばあちゃん, 父, a cousin and their child. Names chosen at build time.
- **The body map** returns for the clinic (day 11).

## Build order (later)
1. News screen + station hub + week 1.
2. Week 2 (health arc, new places: clinic, pharmacy, post office).
3. Week 3 (izakaya, bakery).
4. Week 4 (銭湯).
5. Week 5 (実家 setting, shrine).
Each as its own plan with the same review loop as Stage 2.
