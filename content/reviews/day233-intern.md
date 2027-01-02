# Review: day233-intern

prompt: content/REVIEWING.md · input: review/day233-intern.md

No Gemini in Build 34: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; office 朝, Tue 20 July (ruling 3; C T). 26 nodes, no variants (the player polite to 林さん on her first day, no first person or gendered endings).
- **林さん (controller ruling):** 林 美玲 (りん めいれい), from 台中, 台湾; third-year 情報 student; intern Tue 20 – Fri 30 July; the player is her 指導係 (as with 藤井さん in April, canon 123); her seat is next to 藤井さん. Readings: 林さん りんさん, 林美玲／林　美玲 りんめいれい (glossed names). Her Japanese is polite and a little formal (勉強させていただきます, 〜と申します); **one natural slip, never commented on:** 「初めてので」 in her self-introduction (lin_intro; the hint note gives the meaning of 初めてなので only). Her guess 「野菜の、ほうれん草ですか？」 is her own; 藤井さん laughs that she thought so too in April — nobody laughs at 林さん.
- **Slip:** c_greet option 3, 「はやしさんですね」 (the Japanese reading) → slip_name (she smiles: it happens a lot in Japan) → c_greet_again (two apologies). Etiquette note hedged: ask how to read a foreign name if unsure.
- **Bubble tea:** 「台中のお店が始めた、と言われています」 (hedged; the commonly told story, no shop named).
- **Typed q_word:** "stand-up meeting" in Japanese → 朝会 (prefix grid × core: です／と言います／って言います／と言うんです／と呼んでいます etc.; plus 朝の会議です). Branch b_chourei: 朝礼, 朝のミーティング, ミーティングです, スタンドアップミーティングです (real words, so accepted; she notes both, as 部長 said 朝会). Probe with the real JMdict: 42 inputs, all as expected (incl. ちょうかい, うちでは朝会って呼んでます, さっきのは朝会だよ, 朝会ですね, 朝会っていうんです; branch: ちょうれい, 朝礼と言います; misses: 会議です, 朝です, はい, わかりません, 十時です, bare ミーティング, 朝会じゃないです, 夕会です, 会社です, スタンドアップです).
- **Targets** (all-profile nodes; the test checks every profile):
  - g-wa-go-de-nan: lin_q (英語の「stand-up meeting」は、日本語で何ですか), fujii_kayou (「がんばって」は、中国語で何ですか → 「加油」). New vs day62 (a tourist and the 改札) and day178 (陽太くん's English words).
  - g-shitte-iru: fujii_hello (林さんも、知っていますか), lin_know (もちろん知っています／よく知っていますね／あまり知らない), lin_hourensou (いいえ、知りません). New vs day32 and day190.
  - g-te-kudasaimasen-ka: lin_printer (このプリンターの使い方を、教えてくださいませんか), lin_slow (もう一度、ゆっくり言ってくださいませんか). New vs day61 and day154: an intern to her mentor.
- **Phase 3 (ruling 1):** close — this afternoon the player types Sunday's draft into the template; 林さん reads the 予約システム 手順書 meanwhile.
- Pins: 案内 1154860/1, 打ち込む 1581440/4 (input data), 給湯室 2657750 (merged); glosses 林美玲, 林さん, 指導係, 入館証, 加油 (reading じゃーよう), 報連相 (reading ほうれんそう, as day4).
- validate warnings kept: 入館証／指導係／報連相 (glossed), はやしさん (kana, the slip), スタンドアップミーティング (branch only), せる (させていただきます).
- Sources: authored.

## Claude review (2026-12-28)

Read in full. No changes. 林さん's slip 初めてので is natural and not commented on; りん, not はやし; 報連相 and 加油 are new situations. Set `review: ai-checked`.
