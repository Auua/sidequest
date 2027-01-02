# Review: day272-sale

prompt: content/REVIEWING.md · input: review/day272-sale.md

No Gemini in Build 39: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; 駅前の商店街 昼 (station `away: station-shops`), Sat 28 Aug (ruling 7 and ruling 1; C T). 28 nodes (two branch nodes), 29 teach words. No variants (the 店の人 polite shop speech; the 会長さん plain and warm with かい／だい and no first person (so no new わし canon); the player polite; narration with 私 as in every profile).
- Facts: the sale Sat 28–Sun 29, summer goods half price (浴衣, うちわ, 日傘, サンダル) per the controller rulings; fine weather (controller note: sunny every day since the typhoon); she already owns a 浴衣 (canon 230/237/244) and a 日傘 (canon 255/257), so she buys neither; the 手ぬぐい shop, its 店の人 and the 千百円（税込） price from canon 252; 父 wore the 手ぬぐい round his neck in the 田んぼ (canon 257/258), read through `papa_tenugui` (inaho | tonbo | unset). New: autumn patterns incl. 月とうさぎ for the 十五夜 (Wed 15 Sep; no date said in the quest beyond 九月); summer patterns half price (五百五十円); she buys one (金魚 | 朝顔, not tracked); the 会長さん buys one; autumn decorations from next week.
- Slip: c_pick option 3 (「これ、売れ残りだから、安いんですね」) → staff_slip → c_pick_again (two reworded options). Different from 252's discount slip. Etiquette hedged.
- Targets (every profile, every path, no variants): g-nanka-nante on n_yukata (浴衣なんて、来年の夏まで着ないし) and kaicho_nanka (年寄りなんか、夏も冬も、一年中この手ぬぐいさ: self-deprecating); g-you-na-ki-ga-suru on n_autumn (この店の中は、もう秋のような気がする) and staff_autumn (夏が終わったような気がするんです). New situations vs day97/167 and day81/165.
- Typed q_half: 五百五十円 (grid 6 prefixes × 9 cores); branch 二枚で千百円 (3 × 6) → kaicho_two. Probe with the real JMdict, 42 inputs × f-m and m-m = 84: 82 as expected on the first run; the two misses were 五百五十円でございます (added to the core). Accepted 550円, ５５０円, ごひゃくごじゅうえん, 550えんです, 1枚550円です, 税込で550円です, えっと、五百五十円です, 五百五十円だよ／だね, 半額だと五百五十円です; branch 2枚で1100円です, 2枚で1,100円です, 半額だと二枚で千百円です; rejected 五百円, 千百円, 1100円です, 六百円, 五百五十 (no 円), 550, 五百六十円, 五十五円, 五千五百円, 千円, 五百五十円くらいです, 半額です, 安いです, わかりません.
- Pins/readings: 柄 1508300/1, 札 ふだ 1298970/2, 紅葉 もみじ 2857870/2, 額 ひたい 1207510, くたびれる 1003810/2, のぞく 1470840/3; merged 会長さん, 千百円, 五百五十円, 十五夜, 売れ残り, 一年中.
- validate warnings kept: 会長さん (a literal speaker label, as day252), お隣 (in お隣さん, not taught), merged amounts and the date, N in hint notes.
- Source: all authored.

## Claude review (2027-01-01)

Read in full. No changes. The 会長さん's お隣さん is his 盆踊り neighbour (canon 252); papa_tenugui read; the 月とうさぎ pattern as canon 252. Set `review: ai-checked`.
