# Review: day201-good-luck

prompt: content/REVIEWING.md · input: review/day201-good-luck.md

No Gemini in Build 29: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; office 夕方 五時半, Fri 18 June, rain since the morning (news 201: rain, then sunshine at the weekend) (ruling 6; C, one typed answer). 25 nodes, 19 teach words; no variants (the player is polite to everyone, no first person).
- The eve of 鈴木さん's exam (Sat 19 June 十時, the test centre near さくら台駅). Friday is his "no new questions, early to bed" day (canon 186). The team calendar (document) shows the time; 部長 asks the player (typed: 十時から).
- The good-luck chosen: 中村さん's キットカット (きっと勝つ) from the konbini with a message space on the back of the box; 藤井さん has written 「明日は、いつもどおりの鈴木さんで！」; 高橋さん's way is トンカツ the night before (カツで勝つ), his habit since 大阪. The player writes a message (いつもどおりで | 毎日の努力; not tracked). Slip: 「みんな、合格を期待しています！」 (pressure) → slip_reply → c_msg_again with the other two.
- 部長: 今日は、鈴木さんを六時前に帰らせてあげよう (as the plan); his remaining work is three non-urgent mail replies; the player takes them | says Monday is fine (not tracked). Two alarms (canon 186), in bed by nine; トンカツ on the way home; 高橋さん: まるやの生ビール after the exam (canon 193). He leaves at 五時五十分 with the box in his bag's inside pocket.
- 落ちる／すべる never appear in the quest text, hints or notes (test checks it; the only occurrences are in header comments).
- Targets (all-profile nodes, no variants):
  - g-to-ittemo: suzuki_book (全部といっても、セキュリティの章は、まだ二回しか), nakamura_omamori (お守りといっても、コンビニのチョコ), buchou_rest (残りの仕事といっても、メールの返事ぐらいだろ？).
  - g-nai-koto-wa-nai: suzuki_sec (解けないことはないんです。でも、時間がかかって), buchou_ok (受からないことはない……いや、この言い方はよくないな — 部長 hears how lukewarm it sounds and says きっと受かる).
  - g-desho-daro: buchou_sleep (もうやらないんだろ？), nakamura_kitkat (甘いもの、好きでしょ？), nakamura_pen (何か書くでしょ？), buchou_rest (〜ぐらいだろ？). だろ only from 部長 to his staff and でしょ from 中村さん (older) to 鈴木くん and the player, as the note says; 高橋さん keeps his Kansai and carries no target (the note does not cover やろ).
- Pins (checked against JMdict): 章 1351270/1, 解ける 1198910/1 (not 溶ける), 期待 1220570/1, 目覚まし 1535340/1, 残り 1304480, お守り 1002060 (charm, not babysitting), いつもどおり 2069030 (merged reading).
- Probe (real dictionary, 48 answers): all natural forms of 十時から accepted (digits, kana, 明日の／明日は／午前／試験は… prefixes, 〜と思います, 〜と聞いています, 〜って書いてあります, 始まります); 九時, 十時半, 十一時, 午後十時, さくら台, 土曜日 rejected. Only the clipped 「十時からかと」 misses.
- Sources: authored (Tatoeba has no unchanged fit; お先に失礼します is a set phrase).

## Claude review (2026-12-27)

Read in full; 部長 plain and warm, 高橋さん Kansai with no target; 全部といっても／お守りといっても (g-to-ittemo), 解けないことはない／受からないことはない (g-nai-koto-wa-nai, with 部長 catching his own unlucky phrasing), 好きでしょ？／だろ？ (g-desho-daro) natural; no 落ちる／すべる. No changes. Set `review: ai-checked`.
