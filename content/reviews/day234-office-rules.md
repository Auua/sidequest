# Review: day234-office-rules

prompt: content/REVIEWING.md · input: review/day234-office-rules.md

No Gemini in Build 34: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; office 昼, Wed 21 July (土用の丑の日; ruling 4; C), 林さん's second day. 25 nodes, no variants (the player polite to 林さん; no first person but 私).
- **The rules (new canon):** 総務's sheet 【インターンの皆さんへ　社内のルール】 in written 〜こと style: 入館カード always visible, never lent; at doors one person, one card (no 共連れ); lock the PC when leaving the desk; client data and documents (USB, printouts) never leave the office; return the card to 総務 on the last day (Fri 30 July, not stated in the scene beyond 最後の日). Fits canon 120 (the 手順書's 必ず守ること) and 199 (test vs demo data) without repeating them.
- **林さん** (plan ruling; controller rulings): polite, two natural slips that no one corrects and that carry no teach: 「机の上で置いてきてしまいました」 (で for に) and 「とても勉強いたしました」 (too literal for 勉強になりました). Her own Taiwan detail (eel ponds near her town; some eel in Japanese supermarkets comes from 台湾) is true in general and hedged (もある). `readings: { 林さん: りんさん }`. I assumed nothing from day233-intern beyond the rulings (she started yesterday; she sits next to 藤井さん; the player is her mentor).
- **Slip:** c_home option 3 (「一枚だけなら、大丈夫だと思いますよ」) → buchou_slip (部長: 一枚でもだめだ) → c_home_again (two options). Etiquette note hedged (usually; the point is the mentor's example, not grammar). c_lunch and c_door are both-fine choices.
- **Targets** (all-profile nodes, no variants; the test checks every profile):
  - g-nai-to-ikenai: buchou_ask (最初に覚えておかないといけないことばかりだからな), lin_lunch (お昼ごはんの時も、カードを着けていないといけませんか). New vs day64 (a visit; the release deadline).
  - g-cha-ikenai: buchou_lend (部長 plain: カードは、人に貸しちゃいけないよ), n_self (the self-reminder use from the note: 教える私が、ルールを破っちゃいけない). New vs day70 (gifts; a first visit).
  - g-ru-hitsuyou: takahashi_lock (電源まで切る必要はないです), fujii_early (林さん、早く来る必要はないですよ). New vs day34 (a cousin's question) and day151 (packing).
- Sets up day234-super: 中村さん says the 駅前のスーパー's うなぎ go early on 土用の丑の日; the player thinks of dropping in.
- Pins: ロック 1147600 (lock, not rock), かざす 1634190/2, 一通り 1164910/1, 破る 1471200/5, 着ける 1495770/3, 持ち出す 1315600/1, 電源 1443220/1, 離れる 1550840/2, 記録 1223440/1, 共連れ 2592560, 資料 1312820; gloss 入館カード. Readings: 林さん, 一通り, 入館カード, 共連れ and the numbers. I replaced しまう with 入れておく (a しまう pin would also hit the auxiliary てしまう in lin_forgot).
- validate warnings kept: 一時半 (merged time, not taught), 入館カード (glossed), 持ち出せる (potential form in options, not taught).
- No typed node (the plan row is C only). Sources: authored.

## Claude review (2026-12-28)

Read in full. No changes. 林さん's slips (机の上で置いて, 勉強いたしました) are natural and not corrected; 高橋さん's 共連れ explanation in Kansai. Set `review: ai-checked`.
