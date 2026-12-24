# Review: day82-ramen

prompt: content/REVIEWING.md · input: review/day82-ramen.md

No Gemini in Build 12: the controller does the language review and records it with its decisions below.

## Author notes

- All lines authored (no Tatoeba sentence fitted the scene; the g-tsumori-wa-nai examples are verbatim Tatoeba). All profiles, ramen 夜, a little after seven: the usual shop (days 3, 44, 68), 醤油ラーメン, plus gyoza (her diet "taking a break").
- Grammar (new, note created here): g-tsumori-wa-nai (vault "Vつもりはない・つもりだった・たつもり (kiistetty ja toteutumaton aikomus)") in t_sorry (もっと早く言うつもりだった), ramen_comes (聞けたつもりだった, Vたつもり), t_quit (辞めるつもりはない), t_heiki (平気なつもりだった, na-adj). All on every path. Review: g-ba-noni in t_noni (早く話せば…びっくりさせなかったのに) and t_yokohama (近ければ…来られるのに); g-koto-ni-natte-iru in t_suzuki (見てあげることになる); g-temo-shouganai in t_doubt (doubts branch only).
- Flags: reads `tanaka_knows`. f-m + yes → guess (both options) → t_live (his work is in 横浜; living together from April) → t_live2 (she'll tell the team; 内緒). Everyone else (other profiles; f-m no／unset) → t_family (family reasons and her own wish). ハルト is never named; the boyfriend is unnamed as in day 68.
- Etiquette: blaming her for not telling first (hedged: personnel news often can't be shared before the announcement). reply_again offers the two good replies.
- Typed feel_q (寂しくなります; branch: congratulations／encouragement → t_congrats, both rejoin t_heiki) and help_q (任せてください／頑張ります／分かりました; branch: doubts → t_doubt). 大丈夫です is in neither help_q list (ambiguous). さみしい added as plain kana cores (the engine reads 寂しい as さびしい only).
- Probe with the real dictionary (/tmp/sidequest-day82-ramen, not committed): 79/79 as intended. feel_q 40: 17 accepts incl. さみしく／さびしく kana, 淋しく, final ね, contraction 応援してます, filler えっと; 10 branch; 13 rejects (はい, ありがとうございます, 分かりました, 大丈夫です, 悲しいです, 寂しかったです, おめでとう, 寂しくなるな (plain, not her register to 先輩), …). help_q 39: 17 accepts incl. kana and 任せて下さい, 12 doubts, 10 rejects (大丈夫です, はい, 無理です, 自信がない (plain), 了解, …).
- Pins: 平気 sense 2 (fine), のびる sense 5 (noodles go soggy), 並ぶ authored gloss (side by side). Readings: 言い出せ (base 言い出す), 来られる こられる (read きたられる otherwise), 餃子, 湯気, 内緒.
- New canon I chose: she tried to tell the player on day 81 too (written in parallel); she will tell the team about the boyfriend herself; they promise ramen together on her days off.

## Claude review (2026-12-24)

Read in full; no changes. Set `review: ai-checked`.
