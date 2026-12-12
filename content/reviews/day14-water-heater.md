# AI cross-check: day14-water-heater

prompt: content/REVIEWING.md · input: review/day14-water-heater.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

## Gemini run 2026-12-12 (gemini-3.8-flash): failed

Two runs (the first and the one allowed retry) both returned a reply that was not valid JSON, so no findings were recorded:
- try 1: `could not parse the model's reply as findings: Expected double-quoted property name in JSON at position 786 (line 13 column 20)`
- try 2: `could not parse the model's reply as findings: Expected ',' or '}' after property value in JSON at position 847 (line 15 column 52)`

Usage after the two runs: ~$1.88 of the $2.00 monthly cap (estimated). Per the process (one retry on a parse error, limits never
raised), no further run was made.

## Decisions

- 2026-12-12: no Gemini findings to decide (both runs failed to parse). The quest stays `review: unreviewed` until a Gemini run
  succeeds (cap reset on 1 Jan, or the user's call) and the controller's language review is recorded here.
- Author's own pass before the runs: readings 様 (さま, not よう in {player}様), お手数 (おてすう), １１時 (１１時前 read
  いちいちじ otherwise), 給湯器, 管理会社, 伺える (base 伺う), 通れ (base 通る), and the times; 受付 taught on ring (the
  reception sense) instead of on the magnet's 24時間受付; authored glosses for 業者 (contractor) and 交換 (replacement); the
  repairer says みどり管理さんのご依頼で参りました (he is a contractor sent by the management company, not its staff).
- Language review (controller, task-20-review.md, Needs fixes: call realism, registers, slip, notes and timing judged good),
  fix round 1:
  - Important 1, applied: accepts widened at all 7 inputs as listed (tidy: topic/もう/全部/ちゃんと × 片付けてあります／〜よ／
    片付けておきました／きれいにしてあります × どうぞ／こちらへどうぞ tails; closing: ack × 片付けておきます／すぐ片付けます／
    どかしておきます／やっておきます × よろしくお願いします／ありがとうございます／失礼します tails; ask_problem: お湯が出て
    いないんです, reverse order 給湯器が壊れているみたいで、お湯が出ないんです, ランプ／エラー + お湯が出ません, 〜ようです,
    出なくなっちゃって…; retry: １１１が消えません (the node's teach word), 直りません, だめみたいです, the narration's own
    まだランプがついていて、１１１も消えていません; op_visit: leads × 10時 cores × 助かります／お待ちしています tails, 10時で問題
    ありません, 10時ですね。わかりました; display: 出ていました, エラーコードは１１１です, bare １１１番; thank: わざわざ, 早く来て
    いただいて、, 。気をつけます／。お疲れ様でした tails, お疲れ様でした。ありがとうございました; the afternoon branch: 午後の方が
    いいです written by hand, 午後にしてもらえませんか, １２時以降はどうですか). Three-part grids are expanded into the core list
    (the compiler has prefix × core only). Bare はい, お湯, 気をつけます and お疲れ様でした alone stay rejected (tested).
  - Important 2 + Minor 6, applied: order is now op_visit → op_road → aq_gate2 → aq_tell → aq_ok → closing, and op_pm goes
    to op_road, so the aquarium timing check follows the afternoon branch too (tested). aq_ok: 少し遅れても、１１時ごろには終わる
    と思います. op_pm's hint is not flag-specific (hints can't branch on flags), so it stays generic.
  - Important 3, applied: tidy reads 管理会社さんから、まわりを片付けていただくようにお願いしてあると伺っているんですが…… (one
    more てある); note explains お願いしてある and 伺っている.
  - Minor 4, applied: g-jidoushi-te-iru examples 給湯器が壊れているみたいです／赤いランプがついています, plus the action-verb
    hedge (雨が降っている). Minor 5, applied: g-te-aru says the doer may be the speaker, and ×窓が開いてある.
  - Minor 7, applied: door reads みどり管理さんからのご依頼で、給湯器の修理に参りました. Minor 8, applied: 電源 pinned to
    1443220 sense 2 ("power (button)").
  - Optional 9 (ガスメーター check, 作業確認のサイン): not applied, to keep the call short. Optional 10, applied: aq_worry adds
    今日はゆっくり寝るつもりだったのに…… (ハルト's 朝はゆっくり寝てな, day13-recovered). 11: no change needed.
  - Still `review: unreviewed` (Gemini never returned a parseable reply; per the build ruling it stays so until a run succeeds).
