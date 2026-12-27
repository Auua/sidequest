# Review: day197-papa-gift

prompt: content/REVIEWING.md · input: review/day197-papa-gift.md

No Gemini in Build 29: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; station slot `away: depato`, 夕方 六時半, Mon 14 June (ruling 2; C T; news 197: the bigger 父の日 corner, cool things for fathers who feel the heat; cloudy after Sunday's rain). 29 nodes, 30 teach words; no variants (the player is polite to the 店員 and has no first person).
- **The present (agent C's decision, shared with D and E): a 麦わら帽子, size LL (up to 六十一センチ), light, with a sweatband, wrapped in the 父の日 paper (navy with small white stars) with a message card; ¥6,600 by card. She takes it home to post it herself with a short letter (D's day 200).** The hat's style (wide brim with navy | black ribbon | 中折れ) and the card's wording are not tracked. Why the hat: canon 196 (父 暑がり; his straw hat has had a hole in the top for years); 扇子 is no use in the 田んぼ, she can't picture him in a 甚平.
- Corner prices (fictional): 扇子 ¥3,300, 麦わら帽子 from ¥6,600, 甚平 from ¥5,500.
- An older woman (walk-on 女の人) buying a 扇子 for her husband asks for navy (only black and white) and for a lighter one: the two g-wa-arimasen-ka sentences on all-profile lines, a model before the player's own typed ask.
- Typed size_q: grids for bigger size (もう少し／もっと／もうちょっと × ありませんか／ありますか／ございませんか／ないですか／お願いします／見せてください, also without は) and L／LL; branch 1 (サイズは調節できますか and the like) → staff_adjust (the tape only takes it in) → staff_ll. Probe with the real dictionary: 44 answers (29 accept incl. kana, 下さい, fillers, 父は頭が大きいので…; 5 branch; 10 wrong incl. 小さいサイズ, Sはありますか, 色違いはありませんか, bare 大きいサイズ, はい), 0 misses after adding the は-less cores.
- Slip: c_wrap option 3 (包むのは、適当でいいです) → slip_reply (the 店員 hesitates and asks again: 父の日 paper or plain) → c_wrap_again. 適当 also appeared in day150's slip (to ハルト); here it is the shop sense.
- Targets (all-profile nodes, no variants): g-muke open (父の日向けの売り場), staff_show (年配の方向けの麦わら帽子), staff_wrap (父の日向けの包装紙); g-wa-arimasen-ka lady_ask (紺色はありませんか), lady_ask2 (もう少し軽いのはありませんか).
- Pins: 年配 1469090/2, 包む 1584060/1, 適当 1437450/2 (the slip's sense), 調節 1429240, つば 1433790/2 (brim), 柄 1508300, きつい 1003450/4; glosses 中折れ, 汗取り. Readings: 柄 がら, 地 じ (紺の地), 一本 いっぽん, 大きさ, 郵便局 (merged), prices and sizes merged.
- validate warnings kept: お待ち, 父様 (お父様 splits), 汗取り (gloss), M／LL.
- Sources: authored (Tatoeba's 色違いはありませんか (145955) is the note's example; the woman's line adds a pattern and a colour, so it is authored).

## Claude review (2026-12-27)

Read in full; the 麦わら帽子 LL (¥6,600, navy ribbon, a message card) is now canon for days 200–203; 年配の方向け／父の日向け (g-muke), 紺色はありませんか／もう少し軽いのはありませんか (g-wa-arimasen-ka) natural. No changes. Set `review: ai-checked`.
