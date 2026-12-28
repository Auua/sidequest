# Review: day237-kitsuke

prompt: content/REVIEWING.md · input: review/day237-kitsuke.md

No Gemini in Build 34: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; home 夕方, Sat 24 July, 五時 at ３０６ (ruling 7, controller ruling; canon day230-sato). 28 nodes. f-m: the player alone with 佐藤さん (`when: { player: female, partner: male }` variants on sato_hi, dress, c_reply, c_memory, close). f-f, m-f, m-m: 美和さん is there (base text). Male players (`when: { player: male }` on dress, sato_obi): he puts the 浴衣 on himself and she ties the 帯 (canon 230).
- Reads `yukata_pattern` through four branch nodes for her praise at the mirror (p_nade / p_hanabi / p_shima / p_muji; unset → p_plain).
- Typed q_bring: the fourth thing on her day-230 list (浴衣・帯・下駄・ハンカチ). Accept: ハンカチ with です／でした／ですか／だと思います, 持ってきました／持ってきています (with を／も／comma), 汗をふくハンカチ forms, prefix はい／あ、はい. Branch (realistic, not ruled out by the scene): 忘れました forms → sato_lend (she lends hers), then rejoins. `ふく` is pinned to 拭く 1357240 so 汗を拭く is credited.
- Probe (real JMdict, scratch script, not committed): 43 inputs. Accepted: ハンカチ, はんかち, ハンカチです, はい、ハンカチです, ハンカチ持ってきました, ハンカチ持ってきてます, ハンカチも持ってきてます, 汗を拭くハンカチ, あせをふくハンカチ, ハンカチを持って来ました, ハンカチでしたっけ, ハンカチじゃないですか, ハンカチ、ありますよ, ハンカチ持ってきたよ, えっと、ハンカチです, ハンカチ！ … Branch: ハンカチを忘れました, 忘れました, ハンカチ忘れちゃいました, ハンカチ持ってくるの忘れました, ごめんなさい、忘れてしまいました. Rejected (as intended): タオル, タオルです, 手ぬぐい, うちわ, 財布, はい, 何もないです.
- Slip: c_reply option 3 「いえいえ、全然似合っていませんよ」 → slip_reply (私の腕が悪いみたいじゃない) → c_reply_again (two thanks). Etiquette note hedged (modest denials are common; thanking first comes across better).
- Targets (all on nodes every profile sees): g-de-ga-arimasu on sato_news (今夜は河川敷で花火大会があるから…; no variants); g-yori-hou-ga on sato_obi (ぎゅっと締めるより、少しゆるめに結ぶほうが、楽なのよ; male variant おなかの上で締めるより、腰の低いところで締めるほうが…, taught in both); g-gimonshi-mo-nai on sato_back (どこも曲がっていない) and sato_memory (帯のことなんて、何も知らないのに), no variants. New situations vs day60/139/69/54.
- New canon (small): her husband asked every year whether her 帯 was crooked; 佐藤さん's 絆創膏 for the 鼻緒; 主人の分も見てきてね.
- Pins: 帯, 柄, 河川敷, 主人 (as day230-sato); 上がる 1352290/2 (enter a home), 迷う 1532710/2 (hesitate), 腕 1562850/2 (skill), 映える 1600620/2 (be set off), すっきり 1006120/2 (neat), ふく 1357240/1.
- validate warnings kept: ３０６, 六時半 (merged readings; not taught), ハルト (a name, f-m variant).
- Sources: authored (no Tatoeba sentence fitted a neighbour dressing someone).

## Claude review (2026-12-28)

Read in full. No changes. 五時 at ３０６, 左が上, the patterns follow yukata_pattern; 佐藤さん's husband and the 帯 is new canon. Set `review: ai-checked`.
