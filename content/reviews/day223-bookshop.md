# Review: day223-bookshop

prompt: content/REVIEWING.md · input: review/day223-bookshop.md

No Gemini in Build 32: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; station `away: station-shops` 夕方, Sat 10 July (ruling 7; C T). 23 nodes, no variants (the player is polite to the 店員). 本屋「ひだまり書店」 as in canon 188 (opposite the パン屋; the travel shelf beside the stairs). New canon: a 「夏に読みたい本」 table beside the entrance.
- **The summer book (fictional titles from canon 185):** 山口さん's three picks from the library's adult list — 『夏休みの地図』 (novel), 『ひとり旅の朝ごはん』 (travel), 『川の音を聞く』 (walks by rivers) — copied into her 手帳 (memo, document node). She forgot to borrow one at the library last week (Sat 3 July, day 216: the 読み聞かせ filled her head), so she buys one of her own. The 帯 (document node `obi`) are short catchphrases, one per book.
- **Typed q_book** (the 店員's 何かお探しですか): any of the three titles (prefix grid × 21 ways of asking, bare titles too) → its own reply; summer reading in general (夏の本, 小説, 文庫, 夏の読書リストの本 …) → staff_other. All replies send her to the table. Probe with the real dictionary (scratch, not committed): 51 answers, 42 accepted as intended (incl. kana titles, 一人旅 for ひとり旅, ご飯 for ごはん, 置いてますか, ってどこですか-type comma forms); rejected as intended: はい, いいえ, 大丈夫です, 見ているだけです, 本を探しています, 夏休みの日記, 山口さんのおすすめ, 地図はありますか, 旅行の本はどこですか (the last two are not titles from the memo; the hint gives a title).
- **Slip:** c_return option 3, leaving the two unchosen books on the magazine shelf on the way to the till → the 店員 offers to put them back → c_return_again (put them back herself). Etiquette note hedged. (Day 188's slip was photographing pages; this is new.)
- Flag `summer_book` = chizu | asagohan | kawa (c_pick; any is fine). The till: cover and bag (not tracked); tonight with 麦茶 (callback to n_koto).
- Targets (all-profile nodes, no variants; the test checks every profile):
  - g-bakari-de: n_bakari (三冊を代わる代わる手に取るばかりで、なかなか一冊に決められない — about herself, which the note allows), staff_phone (皆さん、スマホを見るばかりで、なかなか本を手に取ってくださらなくて — a mild complaint). New vs day139 (藤井さん's 見るばかりで at the flea market: here a different verb and the shop's view).
  - g-koto-nominal: n_koto (冷たい麦茶を飲みながら本を読むことが、子どものころの夏の楽しみだった), obi (歩くことは、聞くことだ).
- Pins: 帯 1410410/2 (a book's paper band), 台 1412560/1, 文庫 1505340/2 (paperback), 迷う 1532710/2 (can't decide), 手に取る 1895840 (merged 手に取る／手に取っ). Readings: オレンジ色 おれんじいろ, 代わる代わる, 帯 おび, 文庫.
- validate warnings kept: 思い出せる (option), おかけ.
- Sources: authored.

## Claude review (2026-12-27)

Read in full. No changes. ひだまり書店 and 山口さん's three titles agree with canon 185 and 187. Set `review: ai-checked`.
