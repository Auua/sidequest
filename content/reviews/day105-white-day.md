# Review: day105-white-day

prompt: content/REVIEWING.md · input: review/day105-white-day.md

No Gemini in Build 15: the controller does the language review and records it with its decisions below.

## Author notes

- f-m only, station `away: park` 昼 (ruling 8; C T). White Day in 中央公園: plum over, cherry buds still hard (news 105: 開花 in the south; news 100: here about 24 Mar, 満開 about 1 Apr). ハルト's return for the 本命 生チョコ (day 77, 「ホワイトデー、ちゃんとお返しするから」): a tin of cookies he baked himself because she made hers; he asked his mother for the recipe (she got carried away: an hour on the phone; fits her warmth from days 76–83); the first batch burnt. Their own 花見: by day in this park, a weekend at full bloom, weather permitting; ハルト makes the bento; the date is left to the weather (ruling 3 / Review Focus 5: nothing fixed). The team 花見 is named only as tentative Fri 2 Apr 夜桜. 24 nodes, 24 teach words.
- Grammar: g-sae-ba (new; vault "Vさえ～ば (kunhan vain)", checked by validate with VAULT_DIR): h_sae 作りさえすれば (ます-stem + さえすれば, the vault form), h_hanami 天気さえよければ, h_bento {player}さえよければ, walk いられさえすれば. The て形＋さえ＋いれば half is taught in day105-sato (歩いてさえいれば), which every profile plays (ruling 9). Review: g-tara (h_bench 満開になったら, close 咲いたら).
- Typed node and probe (real JMdict, /tmp/sidequest-day105/, not committed): h_eat 45/45 as intended. Accepted: おいしい／うまい／おいしかった with うん・すごく・本当に・とても・めっちゃ, さくさくしてる, バターの香りがする, 店のみたい, 「ちょっと焦げてるけどおいしい」 and similar; branch h_honest: ちょっと苦い／少し焦げてる／ちょっと固い (the brown edges were shown in `eat`). Misses: はい, うん, まずい, まあまあ (lukewarm; left out on purpose), 甘い alone, ありがとう, いらない.
- Etiquette: react option 3 「え、三倍返しじゃないの？（笑）」 → react_again (two thanks). Mirrors day 77's 義理チョコ joke.
- Sources: all authored (Tatoeba has no fitting さえ〜ば dialogue lines; the grammar note uses tatoeba:177855, 177667, 12453472 verbatim).
- Pins: お返し 1002640/1, 焼く 1350600/4 (bake), しまう 1305380/3 (put away), 端 1581610/1 read はし; glosses for すげえ, さくっと. Readings: 十日 とおか, もう一回 いっかい, この辺 このへん, 二十四日, 三月十四日, 四月二日, ふぞろい (merged), 夜桜, 日にち.
- New canon facts for later quests: the cookie tin (round, with a ribbon); ハルトのお母さん gave the recipe; ハルト offered to make the 花見 bento.

## Claude review (2026-12-24)

Read in full; no changes. Set `review: ai-checked`.
