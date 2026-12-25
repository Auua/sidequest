# Review: day157-kashiwa-mochi

prompt: content/REVIEWING.md · input: review/day157-kashiwa-mochi.md

No Gemini in Build 23: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles, home 昼 at 佐藤さん's flat (ruling 4; C T). 30 nodes with the end, 27 teach words, one typed answer.
- Sources: all authored (no Tatoeba sentence fits 柏餅 making). Recipe steps are the standard home 柏餅 method (上新粉 + hot water, steam, knead again, fill, fold, wrap, steam again); day 146's facts kept (上新粉, home-made あんこ, the leaf not eaten, 家が続く).
- Time: 佐藤さん's LINE moves everyone to 十時 (ruling 4), so it holds whichever day-146 answer the player gave.
- Targets (all on lines with no variant, on every path):
  - g-ga-suru: smell (あんこの甘いにおいがする), steam1 (蒸し器の音がする), steam2 (柏の葉のいいにおいがした), taste (葉っぱの香りがする). day20-market had sausages and bells.
  - g-zutsu: knead (お湯は、少しずつ), knead2 (一人いくつずつ), count_ok (一人四つずつ). day74-errands had shop orders.
  - g-ppanashi: wash (お水、出しっぱなしよ: 中島さん to 蓮), fire (蒸し器の火、つけっぱなし: 美和 forgot the timer). day79-review-junior had log output.
- Etiquette: c_miwa option 3 agrees with 佐藤さん that 美和 is clumsy → miwa_slip → c_miwa_again (two options).
- Variants: 蓮くん's お姉ちゃん／お兄ちゃん (ren_hi, ren_leaf). The player's casual lines to 蓮くん have no first person; her polite lines use 私 (fine for all players).
- Typed `count`: grid of 16 prefixes (一人, みんな, 全員, 五人で, 二十枚だから…) × 21 cores (四つずつ, 四個ずつ, 四枚ずつ, 四つ, 〜です／包めます／作れます／でしょうか／だと思います…). Probe with the real JMdict: 42 natural answers accepted (digits, kana よっつ, 4こ, fillers, final ね／よ), 16 wrong ones rejected (五つずつ, 三つずつ, 二十個, 四人, 4ずつ, はい, 四つずつください…). よんこずつ matches 四個ずつ (a correct reading).
- Pins: 生地 1379330/2 (dough), 調子 1429170/2, こねる 1567410/1, はみ出す, 折る 1385910/2 (fold), はがす, 柔らかさ (merged reading); readings 間 あいだ, LINE らいん, 蒸し器 むしき.
- Validator warnings kept: LINE (pinned reading, no entry), 二十分／二十枚 (merged numbers), 作れる／がんばれる (potential forms in hints/text), せる (hint text).

## Claude review (2026-12-25)

Read in full in every profile (male variants: お兄ちゃん, the men's bath with the おじいさん); checked against canon (days 84, 146, 150, 151) and news 157; no changes. Set `review: ai-checked`.
