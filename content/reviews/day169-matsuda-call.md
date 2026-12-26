# Review: day169-matsuda-call

prompt: content/REVIEWING.md · input: review/day169-matsuda-call.md

No Gemini in Build 25: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles, office 昼 (ruling 2; C T). Mon 17 May, just after 一時, day one of full testing. 松田さん phones (外線) with 森課長's request three days before the demo: could reception's 予約一覧 show, per slot, how many people are on the waiting list (井上さん could answer phone questions). 26 nodes, 22 teach words, no variants (the player's plain lines to 藤井さん have no first person).
- Chosen (ruling 2: "after the demo"): she promises an answer by 四時 (森課長 goes out at four), consults 高橋さん (under half a day to build, but the 予約一覧 also carries the day-162 red-text notice and would need retesting; a change three days before the demo may break something) and 藤井さん (that screen's tests all passed this morning); 部長 overhears: not a refusal, say it will be discussed properly after the demo. She calls back before the promised time; 森課長: 無理に急がなくていい、デモのあとで、ぜひ; it is discussed with 井上さん's notebook input screen (canon day 162). Confirmation mail (テスト中のため). 藤井さん asks to write its tests. So the demo (day 172) shows the screens as they are; nothing new on reception's screen.
- Targets (169 repeats, all-profile, no variants): g-kanousei: takahashi2 (ほかの所が動かんようになる可能性もありますわ: risk talk at work). g-tame-genin: mail (現在、全体のテスト中のため、画面の変更は…: a business mail, the written register the note names). The three 169 targets are all in day169-umbrella with two nodes each; g-ippou-da did not fit here naturally.
- Etiquette: c_answer option 3 (もしもし、{player}です on the company line) → c_answer_again (言い直そう; the two company greetings with 失礼いたしました). Hedged: usually the company name; もしもし mostly for personal calls. Narration (hangup) also shows the caller hanging up first.
- Typed: time_q (repeating the deadline: 四時までに＋ご連絡／連絡／お電話／電話／お返事／返事／折り返しお電話, します／いたします／させていただきます, 必ず, with 承知しました／かしこまりました／わかりました／はい; 四時までですね). Branch b1: an earlier promise (二時, 二時半, 三時, 三時半, 三時ごろ) → matsuda_early (そんなに早く) and the callback says 約束の時間より前に, so both paths agree. Rejected: bare はい／わかりました／承知しました (skip the time), 五時, 四時半, 四時から, 四時に (he leaves at four), 明日, past tense. Probe with the real JMdict: 42 answers (23 accept, 9 branch, 10 wrong), 0 unexpected.
- Pins: 外線 1203910, 枠 1562610/5 (time slot), 外出 1203800, 折り返し 1385890/1, 表示 1489610/2, 受話器 1330090, 通る 1433030/8 (a test passes), いじる 1560700/2, 大事 1413940/1, 助かる 1344380/3, 無理 1530970/3 (無理に).
- validate warnings kept: 青葉システム (merged company name), 予約一覧 (予約＋一覧, not taught), 二時半／三時半 (merged times in the branch), お忙しい, お伝え (honorific prefixes), せる (split causative in させて).
- Sources: all authored.

## Claude review (2026-12-25)

Read in full in every profile; 高橋さん's Kansai is right; checked against canon (燃えるゴミ on Tuesdays, the navy umbrella of day 171, the demo of day 172 with nothing new on reception's screen) and news 169–170. No changes. Set `review: ai-checked`.
