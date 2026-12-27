# Review: day209-chinowa

prompt: content/REVIEWING.md · input: review/day209-chinowa.md

No Gemini in Build 30: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; station away slot `town-shrine`, 昼, Sat 26 June (ruling 7; C T). Hot and humid (ruling 1). 27 nodes, 44 teach words. As the controller ruling says, the player met 佐藤さん and 蓮くん at 十時半 at グリーンハイツ's entrance and they walked to the shrine; 中島さん is not there (not said why, only that 佐藤さん brought him; nothing about her day is invented).
- The custom, kept to what is widely documented: 夏越の祓 at the end of June clears away the half year's impurities; the 茅の輪 is walked in a figure eight (bow, through, round to the left; bow, through, right; bow, through, left; bow, through once more and on to the 本殿); the paper 人形 (ひとがた) takes your name and age, you stroke your body with it and breathe on it, and leave it with the shrine. The number of breaths (三回) is the board's, as many shrines print it. Left/right foot first and the recited poem are left out on purpose (they vary by shrine).
- Bring-back targets, all on nodes with no variant, on every path:
  - **g-gimonshi-temo**: s_heat (佐藤さん: どんなに暑くても、これだけは、毎年来るのよ — the plan's line), ren_temo (蓮くん: 何回回っても、目が回らなかったよ). Also in day209-sento.
  - **g-furi-wo-suru**: n_furi (知っているふりをしている — he says 保育園's teacher told him but keeps glancing at the board), n_right (佐藤さん pretends not to see him run right, the kind use), n_scared (he holds the 人形 at arm's length: こわくないふり). Day 123 used it for an April Fool's joke; a child's bravado and a kind pretence are new.
  - **g-koto-wa-ga**: me_koto (知っていることは知っているけど、順番は……あまり自信がない — the plan's line, as the player's thought), s_end (暑いことは暑いけど、くぐると、なんだか気持ちがすっとするでしょう？). Day 113 used it for clothes.
- Typed ren_ask (蓮くん: つぎ、どっち？ after the first round to the left; the board is shown first): grid prefix {'', 次は, 今度は, 二回目は} × {右, 右です, 右に回る(んだ／よ／ります), 右に回ろう, 右回り(です), 右だって, 右って書いてある／あった, 右に行く, 右に行こう, 右へ回る, 右側}. Only 右 is right by the board; 左 is a miss (tested), the hints point back to the board. Probe (real dictionary): 46 answers, 0 mismatches (みぎ, みぎまわり, 2回目は右, つぎは右, 右だよ, 右に回ろうね, あ、右 accepted; 左, ひだり, また左, 次は左, まっすぐ, 前, 右と左, はい, 本殿 rejected).
- Slip: c_grass option 3 (pulling out a stalk of 茅 for 蓮くん to take home) → grass_slip (佐藤さん: 抜いちゃだめよ; some used to take one as a charm, but it is everyone's ring; the board said so) → grass_again (two other replies). The board carries 「※茅を抜かないでください」 so the scene shows the rule first.
- Variants: ren_ask and ren_scared only (お兄ちゃん for male players); they teach nothing. The player's options have no first person.
- Pins: 祓う 2183000 (text uses 祓う, not 払う); 移す 1158160/1; 目が回る 1535090 (merged 目が回ら); 胸を張る 2029360 (merged 胸を張っ); ちらちら 1007910/4 ("glancing"); すっと 1006140/3 ("to feel refreshed"); 過ごす 1196000/1 (過ごせる with base). Glosses: 茅の輪, 夏越の祓, 人形 (ひとがた, not にんぎょう), 茅 (かや).
- validate warnings kept: 茅の輪, 茅, 人形, 夏越の祓 not in the dictionary (authored glosses); 十時半 (merged); お納め (board); 本当は and "X" (notes).
- Sources: authored.

## Claude review (2026-12-27)

Read in full. The 茅の輪 order (一礼, くぐって左, 右, 左, then through to the 本殿) and the 人形 (name and age, stroke the body, breathe three times) are right; 蓮くん's お姉ちゃん／お兄ちゃん and 保育園 agree with canon; 十時半 at the entrance agrees with day 206. どんなに暑くても／何回回っても (g-gimonshi-temo), 知っているふりをしている／見ないふり／こわくないふり (g-furi-wo-suru), 知っていることは知っているけど／暑いことは暑いけど (g-koto-wa-ga) natural. No changes. Set `review: ai-checked`.
