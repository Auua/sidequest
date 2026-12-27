# Review: day195-train-tsukimi

prompt: content/REVIEWING.md · input: review/day195-train-tsukimi.md

No Gemini in Build 28: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; station `away: train-local` 朝, Sat 12 June (ruling 7; D T). 26 nodes, 20 teach words per profile. Companion: 藤井さん in the base nodes (c_greet, comp_talk, close, and the choices c_hi, c_talk whose options address her); f-m: ハルト replaces her on each of these through `variants: when: { player: female, partner: male }` (open's narration too: いつもの改札 at 九時 instead of the entrance at 八時四十分). Romance only in f-m variants: c_hi option 2 and c_talk option 1, partner +1 each. The player speaks plain to 藤井さん with no first person and no gendered endings, so no male variants.
- Bring-back targets, all on nodes with no variant, spoken by people other than the companion: **g-nan-nani** visitor_ask (何番線ですか, the older woman to the 駅員), woman_q (何分ぐらい), boy_ask (なに？, kana), mother2 (何だろうね); **g-joshi-wa** ekiin_ans (月見町までは、乗り換えなしで), woman_q (月見町までは), mother (電車の中では、静かにしようね), banner (月見寺へは、駅から歩いて十分です — the written へは). New situations: day 36 used 何 about a souvenir's flavour, day 58 は after particles at city hall.
- Choices: 一番線 for 下り 月見町方面 (no platform was in canon; agent C's day191-tourist may name one: reconcile). Light rain all day (agent C's day 194 forecast is not in my branch: reconcile). The day-191 tourists are not used (C's quest unseen); the walk-ons are an older couple (photo hobby, tripod — they reappear in day195-ajisai) and a mother with a small boy.
- Slip: umbrella option 3 (the wet umbrella on the free seat) → umb_slip (the woman: こちら、座ってもいいかしら。……あら、ぬれちゃってるわね) → umb_again (the two good options).
- Typed: woman_q, the time to 月見町. Accept: 一時間 forms (ぐらい／くらい／ほど／ちょっと, です／かかります／bare／だと思います／かな, 六十分, 一時間三分／六十三分) × prefix 確か／たぶん; branch: the arrival time 十時十五分 (に着きます／着です／ごろ／予定です), a fair answer to the same question, to woman_time and back. Probe with the real dictionary: 45/45 as expected (25 accepted incl. digits 1時間／60分／63分, kana, えっと and final よ; 9 rejected: 三十分, 二時間, 一時間半, 十時, 九時十二分, はい, わかりません; 11 branch incl. 10時15分, 10:15).
- Pins: 主人 1579780/2 (husband), 年配 1469090/2 (elderly), 留める 1310670/6 (fasten), 直通 1431440, しずく 1437210, まつり 1604130. Readings: 何 なん (every kanji 何 here is なん; the boy's なに is kana), 着 ちゃく (noun, for 十時十五分着 in the accepts), 番線, merged times and dates.
- validate warnings kept: 六月十二日 (merged date), 月見寺, ハルト (names), 座れる (potential; furigana right).
- Sources: authored. Tatoeba searched (車内では…, 電車の中では…): 11218623 (ご乗車の皆様、車内ではマナーを守りましょう…) is about priority seats and doesn't fit unchanged.

## Claude review (2026-12-27)

Read in full in both companions (base 藤井さん, f-m ハルト; every companion node and its options have the f-m variant, checked). 何番線／何分／なに (g-nan-nani) and 月見町までは／電車の中では (g-joshi-wa) on non-companion nodes; trains agree with canon 111/189 (一番線 is new canon). Narration used こっち for the player in three places (私のかばん／私のとなりの席／私の顔 now). Set `review: ai-checked`.
