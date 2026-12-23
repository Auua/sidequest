# Review: day34-nengajo-replies

prompt: content/REVIEWING.md · input: review/day34-nengajo-replies.md

No Gemini in Build 5 (Anna, 2026-12-23): the controller does the language review and records it with its decisions below.

## Author notes

Written by the implementer (Claude, agent F), 2026-12-23. All lines `source: authored`. 25 nodes, all profiles (f-m variant on `flat` names ハルト among the day-20 recipients). No-walk slot `away: jikka`, 夜. No flags read or set.

- **Decision asked by the plan (where day 20's replies go):** day 20's cards (山本部長, 田中先輩, 中村さん, 鈴木さん, the university friend; f-m ハルト) went out with her flat's address, so their replies wait in the flat's 郵便受け until 3 Jan (day35-back may show them; nothing requires it). At the 実家 only old friends who know just the 実家 address write: this year one card, from 高校の時の友達 美咲 (高橋美咲, 旧姓 木村; married last year, lives in the 実家's city), who was not on her day-20 list, so she replies tonight.
- Facts: no 年賀状 delivery on 2 Jan (Japan Post since 2004); reply within 松の内 (about the 7th; the 15th in some regions, noted in the hint), after that a 寒中見舞い; 年賀状じまい (父 cuts down from next year). 母 casual (〜のよ, 〜わね); 父 stiff です／ます (canon); おばあちゃん's smartphone (ruling 3) mentioned lightly; nothing else from days 30–33 depended on.
- The card (document) is a typical friend's card: あけましておめでとう, 昨年、結婚しました, 今年こそ会おうね, 令和九年 元旦, the name with （旧姓 木村）.
- Grammar: no new target. Review: g-kankeisetsu (here: 実家の住所しか知らない昔の友達), g-mada-te-inai (react; typed not_sent), g-ta-hou-ga-ii (mama_advice), g-you-to-omotte-iru (chichi_jimai).
- Etiquette slip: first_line option 3 (ごめん、美咲に出すのを忘れてた！) → first_again. Note hedged (さびしく思う人もいます; 遅れたことは書かなくてもかまいません). Option `en` doesn't flag it.
- Typed: not_sent (only "not sent" fits canon, no branch; 出した／はい rejected), reply (every warm yes to 今年こそ会おうね, with a time or a 連絡するね／お幸せに tail), address (高橋美咲様 and plain variants; the old surname 木村… branches to kimura_note (R15: a natural slip that is real Japanese), which rewrites it, then rejoins).
- Readings: 表 おもて, 二人 ふたり, 角 かど, 二日／三日／七日, 令和九年, 宛て; pins 宛て 1448820 s7 "addressed to", 返事 1512220, 年賀はがき 1468270, 年賀状じまい authored gloss.
- validate warnings kept: ハルト, 令和九年, 年賀状じまい (merged), お幸せ／せる (in answers, match), 書ける (hints).
- Teach words: 21 (20 on the main path; 名字 only at kimura_note).
- Probes (/tmp/sidequest-day34, real JMdict, f-m and m-f, not committed): 88/88 as intended on the first run. Intended misses: はい, うん, いいえ, 出した／出しました／もう出した, 書きます, 会わない, 忙しい, 今年もよろしく, おめでとう, 美咲, 美咲様, 高橋, 美咲ちゃん.

## Decisions

(controller's language review)

## Claude review (2026-12-23)

Read in full; no changes. Facts checked: no 年賀状 delivery on 2 Jan (Japan Post, since 2004); 松の内 to the 7th (to the 15th in parts of 関西: the line says 七日ぐらい, fine); 令和九年 = 2027. Set `review: ai-checked`.
