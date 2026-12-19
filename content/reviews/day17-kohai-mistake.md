# AI cross-check: day17-kohai-mistake

prompt: content/REVIEWING.md · input: review/day17-kohai-mistake.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

## Gemini run 2026-12-19: not run

`npm run ai-review day17-kohai-mistake` was blocked by the monthly spending guard (~$1.95 of $2.00 used, next request estimated up to $0.06). No request was made; limits were not raised. Re-run in January, then set `review: ai-checked`.

## Decisions

Decided by the implementer (Claude).

### Author self-check, 2026-12-19 (Claude, Opus)
- 読み lines read; fixes before commit: 版 read ばん → pinned はん (今朝10時の版, a document version); 一人 read いちにん in moshi_side → ひとり; 戻せる／戻せ (potential) get base 戻す so the popup shows the dictionary verb; 書き足し merged with base 書き足す; 変更履歴, 一年目, 指導係 merged with authored glosses.
- Popup senses (export `(teach)` rows): 真っ青 "ghastly pale" (1604080 s2, not "deep blue"), 元 "previous state" (2219590 s2, 元に戻る; not 1260670 "origin"), 版 "edition, version" (1481480 s1), 共有 "sharing" (1235240 s2, as in day15-report), 申し訳 "apology" (1363050; the text says 申し訳ありません, so the teach is 申し訳, not 申し訳ない). The other cards show the sense the scene means.
- Continuity with docs/canon.md: Wed 16 Dec, after lunch. Monday's incident is "今週" (not 昨日); the countermeasure he adds is the day15-report one (a check before deploying for staging files) and the document text matches that wording (デプロイするファイルの中に…入っていないかどうか). The day-8 mail-server slip is "先週のリリース" (Mon 7 Dec, last week from Wed 16 Dec). 鈴木さん: first year, polite, 僕; she is his 指導係. toast_topic = suzuki adds one closing thought; every path ends on the same close line.
- Register: 鈴木さん polite and earnest (申し訳ありません to his 指導係 after a mistake); the player polite-soft to him (です／ます + よ), casual typed replies accepted; 田中先輩 casual-polite (〜の, 〜よ, 私なんて to put him at ease).
- Grammar: Vても in temo_ok／temo_side (消しても、戻せる; もし消しても), her typed ask_temo answer and 田中先輩's いくら気をつけても、失敗する時はする (plus ask_you option 2); もし〜たら in moshi_ok／moshi_side and her typed ask_moshi answer. The g-temo note links the vault note "Vても (vaikka)"; Tatoeba examples 10206640, 149598, 842800, 6015.
- Branches (R15): a reassurance without ても (大丈夫です, 履歴から戻せます) and a request without a condition (いつでも聞いてください, 遠慮しないでください, 分からない時は聞いてください) are correct Japanese, so they branch to temo_side／moshi_side, where 鈴木さん says the idea back with the target form, and rejoin. A bare はい／いいえ is rejected (tested).
- Typed answers probed with the real JMdict (65 probes, /tmp, not committed): all as intended after one round of additions (何かありました？, 大丈夫だよ forms, またすぐ戻せます, 平気です, 〜戻せる, 顔が真っ青ですよ after the question). Engine gap: 消しちゃっても is not expanded (the engine covers ちゃう／ちゃった／ちゃいます, not ちゃって), so three 〜ちゃっても cores are listed by hand with a comment.
- Etiquette: the slip どうしてすぐ言わなかったんですか？ 障害があったばかりなのに。 names the social point (a "why" question first, to a junior who has just owned up, can sound like blame and makes the next report harder), is hedged (多いです), and its en is a plain translation. respond_again offers only the two good replies, each opening with ごめんなさい.
- Length: 27 nodes (≤30); 23 teach words in the quest, 20–22 on any one path (責める only after the slip, 慌てる only on temo_side, 挨拶 only on toast_suzuki).
