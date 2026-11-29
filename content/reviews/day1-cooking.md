# AI cross-check: day1-cooking

prompt: content/REVIEWING.md · input: review/day1-cooking.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

No Gemini run has answered yet. Nine attempts on 2026-11-29 all failed: seven spread over about 40 minutes, and two more after code review round 1. In every one: no model in the chain answered (429 quota or rate limit on gemini-3.8-flash and gemini-3.5-flash, 404 on gemini-flash-lite-latest). The quest therefore stays `review: unreviewed`. Re-run `npm run ai-review day1-cooking` once the quota resets.

## Decisions

Decided by the implementer (Claude), 2026-11-29.

There are no Gemini findings to decide yet. Only the author self-check below has been done.

### Author self-check, 2026-11-29 (Claude)
- Every 読み cell in the export and a dump of every hint, option, etiquette and accepted-answer reading were read. Fixes:
  - お腹が空いた was read おなかがあいた. Fixed with `空い: すい`. The step-1 hint now writes すきました in kana, because 空き was read あき.
  - 竹串 was read たけくし. Fixed with `竹串: たけぐし`.
  - 一晩 was read いちばん. Fixed with `一晩: ひとばん`.
  - 一人 was read いちにん in the itadaki note and the 渡し箸 etiquette. Fixed with `一人: ひとり`.
  - 二人 was read ににん in the cut note. Fixed with `二人: ふたり`. That note used to say 「〜人分」＝〜人が…, where 人 was read ひと. It now says 「２人分」＝二人が食べる量.
  - 熱する was read ねつする in the recipe note. Fixed with `熱する: ねっする`.
  - 立て箸 and 渡し箸 were read たてはし and わたしはし. Fixed with `立て箸: たてばし` and `渡し箸: わたしばし`.
  - Number + counter pairs: 2人分 (ふたりぶん), 1本 (いっぽん), 1個 (いっこ), 200グラム (にひゃくグラム), 200ml (にひゃくミリリットル), 15分 (じゅうごふん, read いちごふん), 15ml, 45ml, 3杯 and 三杯 (さんばい, read さんはい). 大さじ3／2 (おおさじさん／に), 小さじ1 (こさじいち) and 3個 (さんこ) were already right.
  - Merged for the popup: 調味料, 一口大, くし形, いただきます, 晩ご飯.
  - The tests assert all of these readings.
- The merged counter words have no JMdict entry, so validate warns "not in dictionary". These are kept, as for the konbini prices.
- Accept lists:
  - Each input has only one correct direction: the recipe gives one amount, and いただきます／ごちそうさまでした each belong to one moment. So there are no branches.
  - 大さじ２ (the sugar and mirin amount) is rejected. いただきます and ごちそうさまでした are rejected at each other's moment.
  - 45ml (= 大さじ３) is accepted.
- Edited after the export: the fry line now ends in the past tense (さっと炒めた), and its hint matches.

### Code review round 1 (controller, 2026-11-29): outcome
These came from the controller's code review, not from Gemini. All items were applied.
- **itadaki:** added 頂きます, 頂きまーす and 頂きます、おいしそう.
- **gochiso:** added ご馳走様 and ご馳走さま on their own.
- **season:** added 大さじ三です, 大さじ３入れる, 大さじ３杯入れる and しょうゆを大さじ３入れる (M11).
- **cut_oops:** now says 「先に皮をむいて、切らないと。」 (M9).
- **season_done:** the hint now says 「大さじ２ずつ入れて」 (M10).
- **itadaki note:** now says 「手を合わせて言う人がいます。」 (M12).
- **g-te-sequence:**
  - 「て形」 is now written 「動詞の「て」の形」 in `pattern` and `ja`, because kuromoji read 形 as かたち (てかたち).
  - The last sentence now says 「最後の動詞だけが、文の時制（過去か今か）やていねいさを決めます。」 (M1).
  - The same 「て形」 fix was made in g-tewa-ikenai.
  - A new test asserts that no grammar note's reading contains てかたち.

### Controller ruling R22 (2026-11-29): outcome
A teach word must now be in the node's own text, because the review card's sentence is that text.
- season: 大さじ is no longer taught here (recipe teaches it).
- taste: 足す／小さじ moved to taste_good. Its text is now 「小さじ１足したら、ちょうどいい味になった。」 (was 「うん、ちょうどいい。」), and its hints were updated.
- phone: 箸置き moved to serve. serve now ends 「お箸は、いつもの箸置きに置いておく。」 and its hints were updated.
- gochiso: ごちそうさま is no longer taught (it is only in the answer).
- These text edits have not had an AI pass yet; the quest is still unreviewed.
