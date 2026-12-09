# AI cross-check: day8-release

prompt: content/REVIEWING.md · input: review/day8-release.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

## Gemini run 2026-12-09 (gemini-3.8-flash)

| # | node | problem | suggested fix |
| --- | --- | --- | --- |
| 1 | ask_deployed (accept) | When 'はい、今' combines with 'デプロイが終わりました', 'はい今' is parsed as the noun 廃婚/拝婚 and wrongly normalized to 'はいこんでぷろいがおわりました' instead of 'はいいまでぷろいがおわりました'. A learner typing kana (はいいまでぷろいがおわりました) will fail to match. | Add 'はい今→はいいま' (or '今デプロイ→いまでぷろい') to readings overrides in day8-release header. |

## Decisions

Decided by the implementer (Claude).

### Gemini run 2026-12-09 (gemini-3.8-flash)
(The first try returned unparseable JSON, "Unterminated string"; the one allowed retry gave this run.)
- **#1 (ask_deployed: はい、今デプロイ… normalised as はいこん…): applied.** Confirmed with a probe: 今 before デプロイ／完了 was read こん, so the kana はいいまでぷろいがおわりました missed. Added `今: いま` to `readings:` (every 今 in the quest is いま); all 今 answers now normalise to いま and the kana form matches.

### Author self-check, 2026-12-09 (Claude)
- Every 読み cell and `(teach)` card in the export was read. Fixes:
  - 本番 showed "performance (as opposed to practice)": pinned to 1523150 sense 5 ("production environment").
  - 届く showed "to reach; to touch": pinned to 1457200 sense 2 ("to be delivered; to arrive").
  - 動かす showed "to move; to shift": pinned to 1451170 sense 4 ("to operate; to set in motion").
  - 無事 pinned to 1530030 sense 2 ("safely; without incident"), for 無事に終わった.
  - 動作 alone showed "movement (of the body)": the taught word is now 動作確認 (one JMdict entry, "operation check"), merged with `readings:`.
  - 14時 じゅうよじ, 20分 にじゅっぷん, 二重 にじゅう, 間 あいだ pinned; their "not in dictionary" warnings are justified in the YAML.
- Accept lists probed with ~70 learner answers; widened with 金曜日の夕方にマージしました, マージは完了しています／終わりました, すぐ書きます, まだです、すみません, object × ending grid for を止めます／止めるんです(よね)／停止します, ちょうど終わりました, 終わっています. Bare はい (all four inputs), bare いいえ (ask_notes), bare 止めます (ask_first) and plain 終わった (ask_deployed: the player speaks です／ます to 田中先輩) are misses.
- Native-editor pass: buchou_come 手順を確認しようか → 手順を一緒に見ておこうか (確認 twice in one line); notes_oops 下書きのつもりで → 書いたつもりでいたけど (the old clause did not explain the slip); closing 同じことをしたことがある → 同じミスをしたことがある; tomaru_fix note no longer uses a bare "N".
