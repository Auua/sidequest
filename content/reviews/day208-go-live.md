# Review: day208-go-live

prompt: content/REVIEWING.md · input: review/day208-go-live.md

No Gemini in Build 30: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; station `away: showroom` 朝, Fri 25 June, go-live (ruling 6; C T). 29 nodes, 41 teach words; no variants (the player speaks keigo to 大川商事, polite to 部長 and 高橋さん, no first person).
- Controller rulings kept: 高橋さん did the 七時 switch-over from the office; he and the player meet outside at 八時五十分 and are in from 九時; the first booking is at 十時 (I did not write "the showroom opens at 十時", since canon 187 has weekday 九時 slots; 十時 is the first booking of this day). Last night's fix: 高橋さん says only 「きのうの夜の修正も、ちゃんと動いてます」 (bug not named). まるや at 七時 (部長 on the phone).
- Scene: 松田さん meets them (井上 without さん to outsiders); 井上さん's manual (canon 197) is stuck beside the PC; her notebook still lies there. 十時, the first customer; the slip is speaking to 井上さん while she serves (c_wait option 3 → matsuda_slip → c_wait_again with the other two). 十時半, a phone booking typed in with the receiver on her shoulder (canon 179). The small surprise (my choice): a walk-in customer for the full 十一時 slot wants to wait; the manual only covers phone customers, so 井上さん asks whether a counter customer may go on the list. Yes: the same 「手帳から入力」 screen (canon 176: phone or desk). The screen shows 十一時 「待ち　２人　→　待ち　３人」. 森課長 arrives and asks how many are waiting (typed). 井上さん and 森課長: 予想に反して; 森課長's thanks (やり通していただいて); 井上さん puts her ten-year notebook in the drawer and will do the whole day on the screen. 十一時半 the call to 部長 (plain-warm); 井上さん will tell the part-timer (パートの者, humble to an outsider) and add it to the manual herself. The waiting customer was called at 十一時十五分; seen off at 十二時半. 高橋さん (Kansai, 僕 not needed): putting the notebook away must have taken courage.
- Targets (all-profile nodes, no variants):
  - g-toosu: mori_toosu (短い期間でしたが、最後までやり通していただいて), inoue_toosu (今日は一日、この画面だけで、やり通してみます). New vs day96 (farewell speech).
  - g-ni-hanshite: inoue_hanshite (予想に反して、お客様のほうが…慣れるのが早くて), mori_hanshite (予想に反して、いつもより静かな受付ですね). New vs day109 (forecast, 花見 rules).
  - g-to-iu-koto-wo: n_call (無事に始まったということを、報告しよう — the player's thought before the call, since a player line can only be an option), buchou_tell (中村さんたちにも、無事に始まったということを、伝えておくよ), inoue_part (窓口のお客様も入れられるということを、伝えておきます). New vs day116.
- Probe (real dictionary, 42 answers): 三人／三名／3人／３人／さんにん／三名様 with です, お待ちです, 待っています, 待っていらっしゃいます, の方がお待ちです, and はい、／今、／今は／満席で／十一時は in front — all accepted; 二人（です）, 二名, 2人, 四人, 一人, 三時, 満席です, 十一時です, bare 三, 三人じゃないです rejected.
- Pins: 打ち込む 1581440/4 (input data), 空く 1586270/4 (vacant), しまう 1305380/3 (put away), 引き出し 1601650/1 (drawer; reading override as noun, kuromoji gave 引き出す). Readings: やり通し → やり通す, 書き足し → 書き足す (cards checked), times, 三人／二人／２人／３人, 三名／二名, names.
- Sources: authored.

## Claude review (2026-12-27)

Read in full. 森課長, 井上さん and 松田さん in business keigo (井上 for their own staff); 部長 plain and warm; 高橋さん Kansai with 僕. Targets natural: 予想に反して (井上さん, 森課長), やり通していただいて／やり通してみます (g-toosu), 無事に始まったということを (g-to-iu-koto-wo, three nodes). The walk-in on the waiting list is a good small surprise. The go-live times agree with the controller rulings (the first booking at 十時, not the opening hour). No changes. Set `review: ai-checked`.
