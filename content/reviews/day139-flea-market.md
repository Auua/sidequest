# Review: day139-flea-market

prompt: content/REVIEWING.md · input: review/day139-flea-market.md

No Gemini in Build 20: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles, station away `park` 昼 (ruling 7; C T). Sat 17 Apr, 十一時〜一時, the 中央公園 flea market (news 139: Sat–Sun, 120 stalls), sunny (ruling 1). 22 nodes (23 with the end), 24 teach words. She sells nothing.
- Targets on all-profile lines: **g-kurai-da** (open: 人出は、まっすぐ歩けないくらいだ; stalls: どれも安くて、びっくりするくらいだ, the plan's example); **g-bakari-de** (f_hi, 藤井さん: 九時から来ているのに、見るばかりで、まだ何も買えていない; lady, the stallholder: 孫に店番を頼んだのに、走り回るばかりで、ちっとも手伝ってくれない). f_thanks repeats 見るばかりで without a teach.
- Review: g-ikura-temo (f_why: いくら安くても、棚や机みたいに大きい物は、一人で持って帰れなくて), g-mitai (f_mitai: 水みたいな色).
- New grammar notes: g-kurai-da, g-bakari-de (vault ids from the brief; validate with VAULT_DIR passes). Examples from Tatoeba verbatim (121979, 168170; 898180, 210253). The kurai note says how it differs from くらい after numbers and from ほど; the bakari-de note how it differs from Vたばかり and g-te-bakari-iru's scope is left alone.
- Story: 藤井さん came at nine (set up in day138-new-senior-drink); the player buys a small blue glass 一輪挿し (the stallholder's daughter's from her student days) for 五百円, or 四百円 after a polite request; 藤井さん two mugs for guests (she wants to have 佐藤さん round). The stallholder is an older woman (`market-staff`, 店の人) with a grandson running round the mat.
- Etiquette: haggle option 3 (百円にしてもらえませんか on a 五百円 item) → haggle_again (pay with an apology for the "joke" | ask 四百円). A polite request for a little off is not a slip.
- Typed ask: the price question (いくらですか／おいくらですか／いくらでしょうか with これ／こちら／この一輪挿し…), or buying outright (これをください, same next); asking to pick it up first (手に取ってもいいですか, 見せてください…) branches to touch, then the price. Probe with the real dictionary: 39 answers (incl. 13 wrong: これ、いくら？, いくら, 高いですか, 安くしてください, 五百円ですか, これは何ですか, きれいですね, はい, いくらでしたか…), 0 mismatches after adding こちら／一輪挿しは and これください. Casual これ、いくら？ is kept out (an older stranger).
- Pins: 人出 1368110, きらきら 1003500, 用 1546200/3 (お客さん用), フリマ gloss. Readings: 一輪挿し, 人出, 店番, フリーマーケット／フリマ (merged), 四百円.
- Validate warnings kept: potential forms (歩ける, 買える, 運べる), price numbers, ずらりと (adverb form; not taught), 本当は (hint).

## Claude review (2026-12-25)

Read in full; no changes. Set `review: ai-checked`.
