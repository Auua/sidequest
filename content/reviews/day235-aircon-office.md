# Review: day235-aircon-office

prompt: content/REVIEWING.md · input: review/day235-aircon-office.md

No Gemini in Build 34: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; office 昼, Thu 22 July, the first 猛暑日 (三十五度; ruling 5; controller ruling; news 235). 23 nodes, no variants (the player polite to everyone, no first person but 私).
- **The breakdown (new canon):** a little after 二時 the office エアコン stops; the wall panel shows a red 「点検」 lamp. 部長 rings the building's 管理会社 (the office building's, not みどり管理); the repairer comes at about 四時: the fan of the 室外機 on the roof had stopped; a part to change, about an hour; running again before 六時 (it was cool again a little after 五時). Until then the team (seven: 部長, 中村さん, 高橋さん, 鈴木さん, 藤井さん, 林さん, the player) works in the 五階 会議室 (its own unit) on laptops. 高橋さん: the サーバー室 has its own unit; fine.
- **Continuity:** 林さん and 藤井さん read the 資料 by the window (agreed in day234-office-rules: from 九時 on Thursday). 林さん compares 台中 (hot, but Japan is more humid). No slip from 林さん on a teach node; 「カタカタという音を聞きました」 is a little literal but correct.
- **Slip:** c_suggest option 3, telling 林さん she may go home (as her mentor, without asking 部長) → buchou_slip (部長: それを決めるのは、私だ; her hours are agreed with her university) → c_suggest_again (two options). Etiquette note hedged. c_check is both fine.
- **Targets** (all-profile nodes, no variants; the test checks every profile):
  - g-te-ita: takahashi_lunch (戻ってきた時は、ちゃんと動いていましたよ), nakamura_copy (コピーをしていたんだけど、その時…変な音がしてた), lin_reading (窓のそばで資料を読んでいました。その時…), repair (室外機のファンが、止まっていました: the state use). New vs day26 and day27.
  - g-sou-desu-yousou: buchou_call (今日は、長い午後になりそうだな), takahashi_server (大丈夫そうです), repair (一時間ぐらいかかりそうです／六時前には、また動きそうですよ). New vs day40 and day234-super. open has hearsay 三十五度まで上がるそうだ (not taught; its note names it as hearsay, the contrast the g-sou-desu-yousou note draws).
- Pins: 猛暑日 2131970, 点検 1441540, 修理 1332400, 湿気 1320410, 移る 1158210/1, 部品 1499480, ファン 1108540/2 (electric fan), 屋上 1182710, ランプ 1140360, 戻る 1535880/2, 別 1509430/2, 超える 1593070/2, 動く 1451210/2, まいる 1302070/5; gloss 室外機. Readings: コピー機, 温度計, いつも通り (merged), 林さん, the numbers. コピー機's card reads コピーき (katakana from kuromoji; agent A's engine task may change it).
- validate warnings kept: 三十五度, 三十度, 一時半, 五階, サーバー室 (merged, not taught), 室外機 (glossed), せる (お待たせしました).
- No typed node (the plan row is C only). Sources: authored.

## Claude review (2026-12-28)

Read in full. No changes. Seven people in the 五階 会議室 is the right count with 林さん; 部長 decides. Set `review: ai-checked`.
