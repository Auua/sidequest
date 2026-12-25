# Review: day125-gift-shop

prompt: content/REVIEWING.md · input: review/day125-gift-shop.md

No Gemini in Build 18: the controller does the language review and records it with its decisions below.

## Author notes

- f-m only, station `away: depato` 昼 (ruling 9; C). The storm moves ハルト's 花見 to Sun 4 Apr (十一時, いつもの改札); she buys the present chosen on day 121 at the seventh-floor キッチン用品売り場. 27 nodes, 27 teach words over all paths (about 20 per path).
- Reads `haruto_gift` (day 121, agent C): knife (三徳包丁 ¥12,000; the staff explains 縁を切る and the 五円玉 custom), apron (navy denim ¥4,800), bento_box (曲げわっぱ ¥6,500). Unset → the bento box, and the flag is set to bento_box on that path only. Rewritten after the controller's note (first draft had her choose at the shop).
- No target (f-m only). Etiquette: wrap option 3 (leave the price tag on) → wrap_slip → wrap_again.
- Typed `need`: a present (誕生日／彼の／彼氏の／恋人の…) or something for the kitchen → gift_branch; 見ているだけです branches to browse → browse_back. Probe: 45 answers with the real JMdict, 0 mismatches (casual 探してる to the shop assistant, bare プレゼント／はい／大丈夫です rejected).
- Pins: 縁 1177490/2, 震える 1366310/1; glosses for 横なぐり, 曲げわっぱ. All authored; no Tatoeba sentence fitted.

## Claude review (2026-12-25)

Read in full; no changes. Set `review: ai-checked`.
