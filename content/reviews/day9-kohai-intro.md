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

### Post-review edits, 2026-12-10 (language review, fix round 1; no new Gemini run)
- ask_trainer: rewritten as a reply grid plus a reply × closing grid (承知しました／かしこまりました／わかりました／はい、喜んで × がんばります／精一杯／よろしくお願いします／いたします／やってみます); added もちろんです, 任せてください, 精一杯がんばります. ぜひお願いします removed (like はい、お願いします it answers an offer, so neither list).
- ask_ramen: added もちろん（好きです）, すごく好き, まあ、好きです, 好きです。よく食べます; not-really branch: 普通かな, あまり食べないんです.
- ask_question: prefixes ここまでで／今までで; cores 質問ありませんか, 何かわからないことはありませんか, わからないことはある, 聞きたいことはない, 何か質問ございますか, 何か気になることはありますか.
- suzuki_question: acknowledgement prefixes そうです、／はい、そうです。／うん、そう。／そう、; casual だよ forms; 毎日10時から, 毎日あるんです, 毎日ありますよ。10時からです. Bare はい／はい、そうです stay rejected.
- Mixed kana-kanji spellings (分かりました, なにか質問) not listed by hand: an engine fix is coming separately.
- Continuity: buchou_reassure no longer says よろしくね; buchou_seat opens with よろしくね。じゃあ、… (fits after both an acceptance and the reassurance).
- buchou_warm now praises spotting and fixing the mail-server problem (true on every day8-release path); gate comments list day5-bonenkai-signup among the buchou sources.
- g-ga-suki: 相手 → 好きなもの・できること…（N）; the negative あまり上手じゃありません is fine about yourself; あります for events (朝会があります); two Tatoeba examples added (84397, 1189858).
- Small lines: suzuki_intro3 hint よろしくお願いします; ask_trainer hint no longer says 「はい」と答えましょう; ramen_not → 今度{player}さんの好きな食べ物も教えてください; buchou_announce このたびこちらに配属 (no double 今日から).
