# Review: day34-hatsuuri

prompt: content/REVIEWING.md · input: review/day34-hatsuuri.md

No Gemini in Build 5 (Anna, 2026-12-23): the controller does the language review and records it with its decisions below.

## Author notes

Written by the implementer (Claude, agent F), 2026-12-23. All lines `source: authored`; grammar-note examples are Tatoeba (ids in the note comments; ocha_echo is authored, close to tatoeba:11582986). 23 nodes, all profiles. No-walk slot `away: jikka-shop`, 昼, right after day34-cousin (理沙ちゃん's invitation).

- Sources and style: 店員 in 接客敬語 (本日から初売りです, 残りわずかとなっております, お待たせいたしました, ポイントカードはお持ちですか); 理沙ちゃん casual (〜んだって, 〜もん, 開けちゃだめ). The board follows real supermarket 福袋 signs (〜円相当, お一人様各一点まで).
- Grammar: g-demo-rei (manjuu おまんじゅうでも買っていこうか, ocha_echo, home お茶でも入れて; typed ocha); vault id as in the coverage map. Review: g-te-miru (bench 開けてみる, risa_bye 応募してみる), g-kankeisetsu (queue 福袋を持った人の長い列).
- Flag set: `fukubukuro` = okashi | coffee (pick / pick_again); read here by `which` (unset → okashi). Later quests may read it (e.g. sweets shared with the children, the coffee mug); nothing does yet.
- Etiquette slip: pick option 3 (ちょっと開けて、中を見てみようか) → pick_again (理沙ちゃん: 開けちゃだめ). Note hedged (どの店でもふつうのルール; some shops sell see-through bags). Option `en` doesn't flag it.
- Branches (R15): ocha — the same offer without でも (お茶を飲もう, 休もう, 休憩しようか…) → ocha_echo, where 理沙ちゃん answers お茶でも飲もう, then rejoins. card has no branch: the player can't have this supermarket's card (はい／持っています rejected; hints say so).
- Readings: 三千円 さんぜんえん, 陽太くん ようたくん, 一人 ひとり; pins 相当 s1, 一点 s4 "one item", わずか s1, 会計 s4 "payment".
- validate warnings kept: 三千円, 陽太くん (merged readings, not taught), 買える (hints), N (notes), せる (お待たせ).
- Teach words: 21 (20 on each path: ぎっしり on the sweets path, 豆 on the coffee path).
- Probes (/tmp/sidequest-day34, real JMdict, f-m and m-f, not committed): 70/70 as intended after one fix round (added お茶でも飲んでかない／飲んでこうか, お茶飲もうか). Intended misses: はい, 持っています, ください, お願いします, a bare いいえ／ない, お茶, お茶でも, 帰ろう, お茶が飲みたい, お茶をください, そうだね.

## Decisions

(controller's language review)

## Claude review (2026-12-23)

Read in full; no changes. Set `review: ai-checked`.
