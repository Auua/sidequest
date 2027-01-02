# Review: day32-toshikoshi

prompt: content/REVIEWING.md · input: review/day32-toshikoshi.md

No Gemini in Build 5 (Anna, 2026-12-23): the controller does the language review and records it with its decisions below.

## Author notes

Written by the implementer (Claude, agent D), 2026-12-23. All lines `source: authored`; grammar-note examples are Tatoeba (ids in the note comments: 手を洗いなさい 148622, 野菜をたくさん食べなさい 79599, 早く家に帰りなさい 2186085, 彼女を知っていますか 86095, いいえ、知りません 229424, 麻雀のやり方を知ってる？ 81436, 今日は本当に寒いなぁ 171495, 疲れたなあ 85918, 彼と会うのが楽しみだなあ 119209). 27 nodes, all profiles, no flags read or set. No-walk slot `{ location: away, away: jikka, time: 夜 }`.

- Scene: 大晦日 night at the 実家, the おせち already packed (day22-mama-call: packed on 大晦日's night), cooking 年越しそば with 母, おばあちゃん and 父 join, 紅白, おばあちゃん goes to bed at about 十時. Ends in her room (no LINE lead-in, so non-f-m profiles end cleanly; day32-yoi-otoshi follows on f-m).
- Speech: 母 casual to the player, polite 〜てください to おばあちゃん (her mother-in-law; called おばあちゃん as Japanese families often do from the children's side, which avoids お義母さん); おばあちゃん soft older casual (〜ねえ, そうかい, あんた to her son); 父 stiff です／ます even at home (ruling 3).
- Grammar: g-nasai (new; wash, grandma_dad, sit, obaachan_eat, bed; mama_grandma contrasts the polite form to an elder), g-shitte-iru (new; why_q, mama_why, knew, singer_q, grandma_no, dad_knows; the note and why_q hints stress 知らない not 知っていない), g-naa (new, created here; eat is ruling 5's Sなあ line for all profiles; day32-yoi-otoshi reuses it). Review: g-nagara (boil, kohaku). Vault ids as in the coverage map (validate passes with VAULT_DIR).
- Typed: why_q — 知らない family (知りません, わからない／わかんない, 忘れた, なんで？／教えて) → mama_why; 知っている family or the reason itself (長生きのため, 細く長く) is correct Japanese and branches (R15) to knew. A bare うん／はい／ううん names no verb and is in no list (tested). singer_q — asking おばあちゃん with 知っている (casual or polite, with or without を／のこと／の名前); この人、誰？ is accepted too (grandma_no answers it). お父さん、… is rejected (the thought names おばあちゃん).
- Etiquette: itadaki — starting alone before everyone is seated (hedged; some families don't mind); itadaki_again offers only the two いただきます.
- Pins: 鍋 s1 (pot), 苦労 1244680 s1, 迎える s4 (as day29), 向こう s2 ("over there"), えび天 authored gloss (no JMdict entry). Merged: 大晦日, 年越しそば, 紅白歌合戦, 夜更かし (split otherwise), 一人 ひとり, 笑 わら.
- validate warnings kept: えび天 (gloss pin), せる (落ち着かせる in a note).
- Teach words: 23 (≈22 on any path; さすが only on knew).
- Probes (/tmp/sidequest-day32-toshikoshi, real JMdict, f-m, not committed): 88/88 as intended after one fix round (added いいえ、, あんまり知らない, わかんない, 〜でしょ, この歌手を知っていますか, 〜のこと／の名前、知ってる, 知ってるの？). Intended misses: うん, はい, ううん, 知っていない, 知っていません, 知りませんでした, おいしいから, 誰？, この歌手 (no verb), この歌手、好き？, お父さん、この歌手知ってる？.

## Decisions

(controller's language review)

## Claude review (2026-12-23)

Read in full. No changes: 〜なさい is used by 母 to her adult daughter (teasing, answered by もう子どもじゃない) and by おばあちゃん to her son; 母 to おばあちゃん stays polite. Set `review: ai-checked`.
