# Review: day34-cousin

prompt: content/REVIEWING.md · input: review/day34-cousin.md

No Gemini in Build 5 (Anna, 2026-12-23): the controller does the language review and records it with its decisions below.

## Author notes

Written by the implementer (Claude, agent F), 2026-12-23. All lines `source: authored`; grammar-note examples are Tatoeba (ids in the note comments). 22 nodes, all profiles (理沙ちゃん says {player}ちゃん, male players {player}くん: variants on risa_ask and risa_thanks), no flags read or set. No-walk slot `away: jikka`, 昼.

- Sources and style: 理沙ちゃん speaks casual student Japanese to an older cousin (〜なんだけど, 〜んでしょ？, そっか, 〜って); the player's replies are casual too. Job-hunting facts kept general and current: a 3rd-year in January looks at winter internships (five days in February), 資格 optional, 文系 hires common in IT, in-company 研修. Tatoeba checked for the patterns (勉強する必要があります 152891, 仕事をする必要はない 122157, 行ってみたら？ 10157889, やってみる 1503523).
- New canon: 理沙ちゃん came alone before lunch (on 元日 she had her バイト); 文学部; the internship's application closes next Friday (8 Jan); she invites the player to the 初売り after lunch (day34-hatsuuri follows on).
- Grammar: g-ru-hitsuyou (risa_prog, bit_study; typed no_need), g-te-miru (risa_try, risa_decide; typed suggest); vault ids as in the coverage map (validate passes with VAULT_DIR). Review: g-ta-hou-ga-ii (bit_study, risa_shikaku), g-ba-hodo (shikaku_ans), g-kankeisetsu (kenshuu: 去年入った後輩).
- Etiquette slip: work_talk option 3 names the client 大川商事 and the day-15 outage's details → work_again (two safe replies, "ごめん、今のは忘れて"). Note hedged (決めている会社が多いです). The option `en` doesn't flag it as a slip.
- Branches (R15): no_need — "study a little" advice (少し勉強したほうがいい, やってみたら, and the bare 勉強する必要がある through the grid's '' prefix) → bit_study, where she adds 入る前にできる必要はない, then rejoins. suggest has no branch: discouraging her doesn't fit (she wants to go); plain advice forms (行ったほうがいい, 行きなよ) are accepted.
- Readings: IT あいてぃー, Python ぱいそん, 一人 ひとり, 五日間 いつかかん, 何でも なんでも, 行っ (行っても) いく; pin 向く s4 "to be suited to".
- validate warnings kept: 五日間 (merged reading, no headword, not taught), V (pattern letter in notes), せる (安心させて).
- Teach words: 21 (年始, 就職活動, 就活, 文学部, 業界, 興味, 文系, 不安, プログラミング, 必要, 研修, 後輩, 向く, インターン, 応募, 締め切り, 資格, 基本, きっかけ, システム, 元気).
- Probes (/tmp/sidequest-day34, real JMdict, f-m and m-f, not committed): 102/102 as intended after one fix round (added ことよろ, 勉強しておかなくてもいい, 〜ほうがいいかも, 行ってみればいいと思う／じゃない／じゃん). Intended misses include はい, おめでとう, よいお年を, 必要です, 勉強しなさい, うん, 行く／行きます, 行けば, 見てみたら, 行かないほうがいい, 行ってきます.

## Decisions

(controller's language review)

## Claude review (2026-12-23)

- The slip option tied 大川商事 (day 29) to the day-15 outage, which canon never says. The slip is now about outage details on a customer's data (「十二月に、うちのテスト用のプログラムが、お客さんの本番のデータを一万二千件も消しちゃって……」, 12480 rows per canon); the etiquette note, hint and test follow.
- Checked: 鈴木さん joined in 2026 (去年 from 2 Jan); 理沙ちゃん absent on 元日 (バイト).
Set `review: ai-checked`.
