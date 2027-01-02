# Review: day233-post

prompt: content/REVIEWING.md · input: review/day233-post.md

No Gemini in Build 34: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; station slot `away: post-office`, 夕方 a little after 六時, Tue 20 July (ruling 3; C T). 22 nodes, no variants (the player polite to the 局員 and the woman, no first person).
- **The card:** yesterday's 金魚 picture postcard (day232-shochu-mimai), no stamp; はがき 八十五円 (controller ruling). The poster (document) as canon/news 200: from 十月一日（金） はがき 八十五円 → 九十五円, 定形の手紙 百十円 → 百二十円 (1 Oct 2027 is a Friday).
- **Slip:** c_window option 3, straight to the free window without a ticket → slip_clerk (恐れ入りますが、番号札をお取りになって…) → c_window_again (two ticket options). Etiquette note hedged (ふつうです).
- **The woman (walk-on 年配の女性, unnamed):** at the 記載台 writing her yearly 暑中見舞い to her grandchild; glasses left at home. She asks the player to read the poster (typed price), asks if she knew it goes up (the player knew: the poster or the news, both June, canon 200; not tracked), and asks her to check the 郵便番号 copied from her 住所録 (no digits given). Her speech: polite with friendly 〜わ／〜の／〜なくちゃ.
- **Window 三, ticket 二十一番:** one 八十五円 stamp — plain | summer design, a blue 朝顔 (the same flower as おばあちゃん's 浴衣, canon 155; not tracked). She sticks it on at the window; the 局員 takes the card (お預かりいたします); to the 実家 Thursday or Friday (hedged: 届くと思います).
- **Typed q_price:** today's price — 八十五円 (prefix grid 今は／はがきは／九月までは… × です／と書いてあります／だそうです; plus 八十五円で、十月から九十五円です and the like). Probe with the real JMdict: 44 inputs, all as expected (incl. 85円, ８５円です, はちじゅうごえん, 今は85円で、10月から95円です, 八十五円だよ; misses: 九十五円です, 95円, 百十円です, 百二十円です, 八十円です, 十月一日です, 九十五円になります, 八十五円じゃないです, 百円です, はい, わかりません; also 八十五円でございます (clerk speech, not the player's)).
- **Targets** (all-profile nodes; the test checks every profile):
  - g-te-kudasaimasen-ka: woman_ask (はがきが今いくらか、あのポスターを、読んでくださいませんか), woman_number (合っているか、見てくださいませんか). New vs day61 and day154: a stranger without her glasses.
  - g-shitte-iru: woman_know (十月から高くなるって、知っていました？ … 全然知らなかったのよ), close (おばあちゃんは、…知っているだろうか). The player's own 「はい、知っています」 (c_know options) is not counted (R22). New vs day32 and day190.
- Pins: 合う 1284430/2, 預かる 1544970/1, 変わる 1510790/1, 寄る 1219680/3, 端 1581610/1, 年配 1469090/2, 助かる 1344380/3, 高い 1283190/2; glosses 暑中見舞い, 記載台, 番号札, 定形, 郵便料金, 住所録.
- validate warnings kept: prices and 十月一日／二十一番 (merged, not taught), glossed words, お待ち.
- Sources: authored.

## Claude review (2026-12-28)

Read in full. No changes. The 十月 postage rise to 九十五円 is in-game canon (fiction); the player is told to take a number, which fits 郵便局 practice. Set `review: ai-checked`.
