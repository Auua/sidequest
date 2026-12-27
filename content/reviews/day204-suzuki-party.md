# Review: day204-suzuki-party

prompt: content/REVIEWING.md · input: review/day204-suzuki-party.md

No Gemini in Build 30: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; office 朝 八時四十分〜九時, Mon 21 June (夏至; news 204), rain again (ruling 2; C T). 26 nodes, 26 teach words; no variants (the player plain to juniors and polite to 中村さん, no first person).
- The celebration before work: 中村さん's whiteboard 「鈴木さん　合格」 (canon 202) with flowers drawn; 藤井さん's sweets: マドレーヌ from 駅前のパン屋, bought on Sunday (she learnt he likes sweet things at the KitKat, canon 201); 中村さん, cutting down on sweets since her health check (canon 134), has one "just for today". 高橋さん's word (八十四点 beats his own first try; the word cards on the train) and 部長's (he kept the sixteen-day plan to the end; 胸を張っていいぞ, echoing his LINE).
- 脆弱性 came up in the exam; 鈴木さん explains it with とは; 中村さん missed it while making tea, so the player tells her (typed); 藤井さん writes it on her own word card (written とは; 例：鍵をかけ忘れた窓, 中村さん's image).
- What next: 鈴木さん asks; 高橋さん: don't rush the next exam, use it at Friday's go-live first; 部長: a qualification shouldn't end when you get it.
- まるや: 部長 sets the celebration for Friday night, go-live day; 高橋さん: Saturday's one beer was on his own, Friday is the proper team toast (controller ruling). 中村さん books it: Fri 25 June, 夜 七時, 六人 (the six of 開発部). The player offers to ring | asks 中村さん (not tracked; 中村さん books either way). Slip: asking 鈴木さん, the 主役, to book → slip_book (中村さん: 主役に予約させて、どうするの) → c_book_again.
- Targets (all-profile nodes, no variants):
  - g-to-wa: s_word (「脆弱性」とは、システムの、攻撃されやすい弱いところのことです), f_card (脆弱性とは、…のこと。 written).
  - g-beki: s_next (次は何を勉強するべきか), t_next (使うてみるべきやと思いますわ; Kansai べきや), b_next (取って終わりにするべきじゃない).
  - g-no-question: n_wazawaza (わざわざ日曜日に、買いに行ってくれたの？), n_how (どうして分かったの？), n_book (そんなに楽しみなの？). All 中村さん, casual to her juniors, wanting the story — the plan's 「どうして分かったの？」 is hers rather than the player's, because a player line can only be a choice option and options cannot carry a teach.
- Pins (checked against JMdict): 昼 1426250/2 (daytime), 描く 1583460/1 with reading 描い→かい (not えがく), 守る 1327120/2 (keep a plan), おかげ 1001640/2, 脆弱性 1721860/2 (security hole), 主役 1326290/2 (central figure), 胸を張る 2029360 (merged), 本番 authored gloss (go-live; JMdict's sense order starts "performance"), 単語カード authored gloss.
- Probe (real dictionary, 43 answers at n_missed): システムの弱いところ(です／のことです), 攻撃されやすい(弱い)ところ, 弱点, セキュリティの穴(みたいなもの), 〜だそうです, 〜って言ってました, kana forms, fillers — all accepted; 強いところ, 攻撃, ウイルス, 脆弱性です, 鍵, 窓, 攻撃されないところ, 弱いです, はい rejected. 0 mismatches.
- Sources: authored (Tatoeba has no 脆弱性 sentence and no fitting celebration line).
- validate warnings kept: 八十四点, 一回目, 六月二十一日 (merged readings), 本番, 単語カード (gloss pins), せる (causative in a hint).

## Claude review (2026-12-27)

Read in full; 部長 plain and warm (鈴木さん), 高橋さん Kansai with 僕 (「僕の一回目より」 agrees with day 202), 中村さん's 鈴木くん. 「脆弱性」とは (g-to-wa), 勉強するべきか／終わりにするべきじゃない (g-beki), 買いに行ってくれたの？／どうして分かったの？ (g-no-question) natural. まるや Fri 七時, six, agrees with day 208. No changes. Set `review: ai-checked`.
