# AI cross-check: day9-kohai-intro

prompt: content/REVIEWING.md · input: review/day9-kohai-intro.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

## Gemini run 2026-12-10 (gemini-3.8-flash)

| # | node | problem | suggested fix |
| --- | --- | --- | --- |
| 1 | suzuki_intro2 | The reading contains mixed romaji and malformed kana typing artifacts ('pyてょん' and 'tyぺscりpt') instead of proper kana readings for Python and TypeScript. | ぱいそんはすこしわかりますがたいぷすくりぷとはまだあまりわかりませんらーめんがだいすきでやすみのひはよくたべにいきますりょうりはあまりじょうずじゃありません |
| 2 | buchou_seat | The reading contains the Arabic numeral '10' ('10じ') instead of kana, preventing proper furigana generation. | ありがとうじゃあすずきさんのせきは{player}さんのとなりねじゅうじからちょうかいだからそれまでにすこしはなしておいて |
| 3 | memo | The reading contains the Arabic numeral '10' ('10じ') instead of kana. | すずきさんはてちょうにちょうかいまいにちじゅうじとかいているまじめなひとみたいだ |
| 4 | tanaka_warm | In English, '{player}さんは説明が上手だから' is translated as 'She's good at explaining things', which misgenders the player in male-player profiles (m-f, m-m). | Morning. Suzuki-san, I'm Tanaka. Nice to meet you. {player} is good at explaining things, so you can relax. If there's anything you don't understand, ask me anything too. |

## Decisions

Decided by the implementer (Claude).

### Gemini run 2026-12-10 (gemini-3.8-flash)
- **#1 (suzuki_intro2: readings of Python／TypeScript): rejected.** Latin-letter words are shown as written with no furigana (as LINE in day1-line); the 読み column's odd kana is only the tokenizer's export artifact and nothing on screen uses it. Writing them in katakana would be less natural for an engineer's self-introduction.
- **#2 (buchou_seat: 10時), #3 (memo: 10時): rejected.** Digits are left without furigana, as in the news files and day8-earthquake (#1–#3 there); 10時 has the regular reading じゅうじ, and the warnings are justified in the quest's comment above `senses:`. Typed answers with 十時／じゅうじ match too.
- **#4 (tanaka_warm: "She's good at explaining" misgenders m-* profiles): applied.** The en now says "Your mentor here is good at explaining things"; hints.en cannot use {player}, and no other English line genders the player.
