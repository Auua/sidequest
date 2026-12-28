# Review: day244-souvenirs

prompt: content/REVIEWING.md · input: review/day244-souvenirs.md

No Gemini in Build 35: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; station slot `away: depato` 昼, Sat 31 July (ruling 7; ruling 1 souvenirs). 25 nodes, no variants (the player is polite to the depato-staff with no first person; 祖母 to the staff, おばあちゃん in narration).
- Setting: the デパート's 地下一階 「地元の名店」 corner (canon 71/147: パン屋の焼き菓子, 栗羊羹 that keeps well). New: a 老舗's summer-only 水ようかん; 金魚飴 from a fictional town 飴屋 (一袋 三百八十円). 日持ち matters because travel is Fri 13 Aug, thirteen days on: both sweets best before the end of September; the 焼き菓子 keep about a month.
- The promised sweet (canon 232: 町のおいしいお菓子; 水ようかん in her thoughts) is chosen here: flag `obon_sweet` = mizuyokan | kuri_yokan (each 千八百円), for week 37.
- Slip: c_kids option 3 (one bag for 陽太くん only; さくらちゃん can share) → feedback → kids_slip (her own thought: さくらちゃん is shy and would say nothing) → only the two-bag options. Etiquette hedged ("people usually…").
- Typed q_boxes: the scene fixes two boxes of twelve (one for the 実家, one for 健太さん's family, canon 217) just before the question; 一つ is a branch → box_one (the staff checks) → q_boxes again. Probe: 45 inputs with the real JMdict (kana, digits, 二箱／2箱／二個, 十二個入りを／12個入りを, でいいです, にしてください, fillers): 43 as expected; misses kept for the doubled requests 二つです、お願いします / 二つください、お願いします. 三つ, はい, お願いします, 二十個入り miss.
- Prices: 1,800 + 2 × 2,160 + 2 × 380 = 六千八百八十円, five items (五点); every price is shown before the total (c_sweet, n_kids, n_think).
- Target g-ku-suru (nodes every profile sees, no variants): n_think (新幹線は通路側の席だし、荷物は、なるべく小さくしたい — the plan's 小さくする, motivated by canon 226's aisle seat) and staff_bag (お荷物が重くなりますので、紙袋を二重にいたしましょうか — noun＋に＋いたす, the humble する; the note says so in hints.note). New vs day62 (haircut) and day27 (curtains). g-kai-dai not used here (no older speaker; the plan leaves it to the 盆踊り).
- Pins: お土産 1002500/2 (as earlier お盆 quests), 守る 1327120/2, 浮かぶ 1497430/3, 年配 1469090/2, 合う 1284430/2, 末 1525250/2, いよいよ 1587670/2. Readings: お土産, 賞味期限, 恥ずかしがり屋, 二重 にじゅう, 二箱 ふたはこ, 一箱 ひとはこ, 一人 ひとり, 顔 かお (kuromoji gave がお), 九月 くがつ, prices.
- Open: the accept export shows 二箱 as にはこ (a counter fused with its number ignores the `readings:` pin); typed ふたはこ still matches (probed).
- Sources: authored.

## Claude review (2026-12-28)

Read in full. No changes. The total checks (1,800 + 2×380 + 2×2,160 = 6,880 円, five items); the sweet is chosen here (flag obon_sweet). Set `review: ai-checked`.
