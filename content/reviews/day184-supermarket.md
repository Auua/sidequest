# Review: day184-supermarket

prompt: content/REVIEWING.md · input: review/day184-supermarket.md

No Gemini in Build 27: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; super 夕方 六時半, Tue 1 June (ruling 3; C T). 23 nodes, 20 teach words; no variants (the player polite to staff with no first person).
- Choices for ruling 3: 氷砂糖 ロック 一キロ ¥450 (and クリスタル ¥480, the small grains); the ロック is for syrup (dissolves slowly). The 店員 is a literal label. She buys only the sugar (the jar is 佐藤さん's spare, canon 181). Slip: pressing a ripe ume (c_touch option 2 → tenin_slip → c_touch_again).
- Agrees with canon 181: one kilo of ume and one of 氷砂糖 per jar, two jars; the typed amount is her own jar (一キロ); 二キロ (the whole box) → b_two, she corrects herself. Agent E: the bag is in her 玄関 with a note for Sat 5 June 十時.
- Targets: g-ga-new-info on p_which (quoted narration: どれが梅シロップ用ですか), tenin_rock (こちらのロックが、梅シロップ用です), tenin_ripe (こちらの黄色いのが、梅干し用なんです). Repeats: g-ni-mieru on tenin_ice (氷に見えるでしょう？) and p_yellow (少し黄色く見えますね); g-totemo-amari on tenin_rock (あまり早く溶けないので) and tenin_slip (slip path). Every path passes the five main nodes; no variants.
- Typed (type_kilo): kilos of ume for her jar. Accept 一キロ (です／だけ／の予定／ぐらい／漬けます／漬けるつもり／にします; with 梅は／私の分は／私のびんは／一つのびんで), 1kg. Branch b_two: 二キロ forms, 2kg. 三キロ, 一袋, 四リットル in neither.
- Probe (real JMdict): 42 inputs incl. digits (1キロ, １キロ), kana いちキロ, 1kg, fillers, wrong amounts → 0 mismatches.
- Pins: 寄る 1219680/3 (stop by), 傷む 1432710/2, 溶ける 1546070/2 (dissolve), 漬ける 1433680/2 (pickle), 奥 1179320/1 (the back), 保存 1513940/1; 梅仕事 authored gloss; `readings:` 一・八 いってんはち, 青梅 あおうめ, 一袋 ひとふくろ.
- validate warnings kept: 六時半, 梅仕事 (authored gloss), 南高梅 (merged name), 1／kg／2 (the 1kg／2kg accepts).
- Sources: all authored.

## Claude review (2026-12-27)

Read in full; どれが梅シロップ用ですか — こちらのロックが (g-ga-new-info) and 氷に見える／黄色く見える (g-ni-mieru) natural. Canon 181: 佐藤さん *gives* the jar — n_need 「びんも借りられる」 → 「びんも一つ、くれるそうだ」, the option 「お借りするので」 → 「いただけるので」 (note updated); the clerk's 「梅シロップは、梅を何キロ漬けられますか」 → 「梅シロップの梅は、何キロですか」. EN updated. Set `review: ai-checked`.
