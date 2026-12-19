# Story canon (days 1–14)

Facts later quests must keep. Add to it when a quest sets a new fact.

- **Calendar:** day N = 2026-11-29 + N. Day 1 Mon 30 Nov. Work starts 9時; 朝会 daily at 10時.
- **Home:** アパート グリーンハイツ, room 305 (3F), lift; 管理会社 みどり管理 (24-hour line). Neighbours: 佐藤さん (older, warm; お互い様; soup on day 12; flag `sato_shopping`, `sato_keeps_parcels`), 山口さん (downstairs, female, met day 3).
- **Office:** 山本部長 (id `yamamoto`), 田中先輩 (the player's senior; 幹事 of the 忘年会), 鈴木さん (junior from day 9; first-year, polite; a little Python, likes ramen, can't cook; the player is his 指導係). Day 8 release done; she forgot to restart the mail server, fixed it. Backups on two servers at 3時.
- **忘年会:** Fri 18 Dec (day 19), 居酒屋「まるや」, 19:00–21:00, 会費 4,000円, 幹事 田中先輩.
- **The cold (days 10–13):** sore throat day 10 (37.2度, f-m chat with ハルト), 38.4度 day 11, called 部長, clinic (flu test negative, a cold, rest 2–3 days; マイナ保険証), pharmacy (お薬手帳; 1日3回食後; may cause drowsiness), back at work Mon 14 Dec (day 15). Humidifier ordered day 11, arrived day 12.
- **Family:** parents a shinkansen ride away; 父 likes 日本酒 (two bottles of 地酒 sent day 9, arrived 10 Dec); `return_day` (e.g. 29) is when she goes home.
- **Partner (f-m: ハルト):** meeting place いつもの駅の改札; the aquarium/zoo route: change at 中央駅 to the 港行き, 水族館前駅 exit 2 / 動物園前駅 exit 1; panda cub on show from day 6. Flags: `aquarium_date`, `weekend_busy`, `haruto_dropoff`, `day14_aquarium` (delayed aquarium date on day 14).
- **Day 14:** water heater (error 111) fixed 10時45分; frozen shady snow at the entrance cleared with 佐藤さん and 山口さん; city 駅伝 closed 駅前 9–12時; clothes path: a black down coat (M) bought at 駅ビルの服屋.
- **Nakamura-san (中村さん):** female coworker on the same team, a little older than the player; her birthday is day 18 (Thu 17 Dec).
- **Baker (パン屋の店主):** runs 駅前のパン屋 (away place, week 3).
- **Places:** station, konbini (regular clerk), supermarket, ramen shop, family restaurant; away: aquarium, zoo, station-shops, post-office, clinic, pharmacy, cafe, clothes-shop; week 3 adds izakaya 居酒屋「まるや」, bakery 駅前のパン屋, park 中央公園 (Christmas market).
- **Week 3 news:** day 15 two-car crash on the 大通り near the station (Sun night, minor injury); day 17 駅前のパン屋's りんごパン (apples grown in the city) wins first place at the prefectural bread contest, queue since Tue; day 18 cold spell through Fri; day 20 Christmas market in 中央公園, 19–25 Dec, 11時–20時, tree lit at 夕方5時; day 21 ~150 volunteers cleaned the river on Sat 19 Dec (300キロ of rubbish).
- **Day 15 incident:** back at work Mon 14 Dec. At 2時 an old test-environment batch (「古いテストデータの削除」: deletes data older than 7 days) deleted 12480 orders on production: the day-8 release overwrote its settings file with the staging one, so it runs every Monday at 2時. Today's 3時 backup came after it; the deleted rows (not the whole database) were restored from Sunday's 3時 backup after the 朝会, all back before noon. 部長: no one's fault (the procedure never checked for staging files); she writes the incident report with the countermeasure by the evening (day15-report). Evening: she hands the report in (restore finished 11時40分; countermeasures: a check item in the 手順書 for staging files before deploying, and deleting the old batch); 部長 shares it with the team.
