# Review: day261-back-to-work

prompt: content/REVIEWING.md · input: review/day261-back-to-work.md

No Gemini in Build 38: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; office 昼, Tue 17 Aug (ruling 3; C, plus one typed node). 28 nodes. No variants: the player's lines have no first person or gendered endings.
- The scene runs from 八時五十分 to the lunch break (the slot label is 昼; rule 3 says "first thing", so the report is at the start). Day 158's return after GW (day158-back-to-work: 四十二件, 連休明け) is a different quest; this one is 五十三件 and 休み明け.
- Facts: in 部長, 高橋さん, 中村さん, 藤井さん, the player; 鈴木さん's desk empty, back tomorrow (canon 254/256, controller ruling). The board and 「山本も守る」 (254). 部長 kept rule one "almost": on Saturday night he lifted the lid once and 家内 caught him before the power was on (ruling 3: "he didn't open his computer… almost"; 256: 家内's promise). 中村さん's callback to その「たぶん」 (254). 高橋さん's mail to 松田さん about the キャンセル待ち mail's deadline splitting at the largest text size (253; 大川商事 back today; no money, nothing promised; he expects the answer in two or three days — controller ruling: Thu 19). The souvenirs wait for tomorrow when 鈴木さん is back (controller ruling: desks Wed 18). 藤井さん says nothing about her score (day 262).
- Typed `report_q` (polite, to 部長): 元気に帰ってきました and its family (まいりました／参りました, 無事（に）, 元気で, 戻って(き)ました, 帰りました, 帰ってきました, 戻りました, ただいま戻りました／帰りました), with 部長、／おはようございます。／お休み、ありがとうございました。 in front or a thanks／よろしく after; おかげさまで、 only in front of the 元気に／無事に cores. Branch: thanks or よろしく alone (no report) → bucho_nudge (うん。……で、三番は？) → nudge_say (she says it again) → rejoin. A bare greeting, はい, 元気です and the casual 元気に帰ってきた miss.
- Probe (real JMdict, scratch/p_report.txt): 46 answers; 32 accepted (incl. げんきにかえってきました, 帰って来ました, 参りました, おかげさまで、元気に帰ってきました, fillers えっと／あの), 7 to the branch (incl. お盆休み、ありがとうございました), 7 rejected as intended (ただいま, おはようございます, はい, 元気です, 元気に帰ってきた, ただいま帰ってきました, 元気に行ってきました). 帰って来ました, 参りました, 無事帰って, 元気で and おかげさまで were added after the first probe.
- Slip: c_first option 3 (まず座って、たまったメールを開く) → feedback → first_slip (中村さん: 三番、三番。メールより先でしょう？) → first_again. Etiquette hedged (greeting boss and colleagues after a long holiday is usual; here 部長 asked for it).
- Targets (nodes with no variants, on every path):
  - g-chau-toku-teru: bucho_confess (パソコンのふたを開けちゃったんだ — 部長 plain), nakamura_tip (先に見とくといいよ), takahashi_matsuda (松田さんにメールしときますわ — Kansai polite), souvenirs (ロッカーに入れといたし), fujii_quiet (慣れちゃって), nakamura_tease (朝からずっとあくびしてるし). Against mail_doc in full written forms (分かれてしまう) — the note's point that work mail uses the full forms. New situations against day72 (keigo coach, kohai question).
  - g-ni-nareru: fujii_quiet (毎日にぎやかなのに慣れちゃって — な-adj＋の＋に慣れる), pace (仕事のペースに慣れるまで — N＋に慣れる, the ruling's example), bucho_rule (体がまだ仕事に慣れていない — the 慣れていない state).
- Pins: ふた 1204540 (not 二), たまる 1552650, ペース 1120510, 定時 1435590/1, 例の 2176410/2, 件 1255940/1, 恐れ入る 1236680/1, 空く 1586270/3, 先 1387210/3, 伸ばす 1600290/4, 分かれる 1606600/2, 戻る 1535880/2, 引き出し 1601650/1 (with a reading override, else the card showed ひきだす), 表示 1489610/2; gloss 休み明け. Readings: 右下 みぎした, 一通 いっつう, 何の なんの, merged ホワイトボード, 休み明け, 五十三件 etc.
- Sources: authored.

## Claude review (2027-01-01)

Read in full. No changes. 部長's rule 3 and the almost-opened laptop; 高橋さん's mail to 松田さん on Tue 17 fits the Thu 19 reply; 鈴木さん off. Set `review: ai-checked`.
