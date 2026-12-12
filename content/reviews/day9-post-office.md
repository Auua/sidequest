# AI cross-check: day9-post-office

prompt: content/REVIEWING.md · input: review/day9-post-office.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

## Gemini run 2026-12-10 (gemini-3.8-flash)

| # | node | problem | suggested fix |
| --- | --- | --- | --- |
| 1 | arrive | 「開いている」 in reference to a shop or counter being open for business is read 「あいている」, not 「ひらいている」. | Update 読み for 開いている from ひらいている to あいている. |
| 2 | ticket_got | The queue number 47 on the ticket is read 「よんじゅうなな」, not 「よんなな」 (which also conflicts with 「よんじゅうななばん」 in the next node call). | Change 読み from ばんごうふだにはよんななとかいてあるそふぁにすわってよばれるのをまとう to ばんごうふだにはよんじゅうななとかいてあるそふぁにすわってよばれるのをまとう. |
| 3 | when (accept) | Because 何日 lacks a reading override, 何日ごろ normalises to なにひごろ instead of なんにちごろ, which causes kana input like 「なんにちごろつきますか」 to be rejected. | Add 何日→なんにち (or 何日ごろ→なんにちごろ) to readings overrides. |

## Decisions

Decided by the implementer (Claude).

### Gemini run 2026-12-10 (gemini-3.8-flash)
- **#1 (arrive: 開いている read ひらいている): applied.** A counter that is open for business is あいている; `readings:` now has 開い → { reading: あい, base: 開く, baseReading: あく }, so the furigana, popup and card use 開く（あく）.
- **#2 (ticket_got: ４７ read よんなな): applied.** The bare number on the ticket is pinned to よんじゅうなな, matching ４７番 in the announcement.
- **#3 (when: 何日ごろ read なにひごろ, so kana input fails): applied.** 何日 → なんにち and the merged key 何日ごろ → なんにちごろ (kuromoji splits it as 何＋日ごろ); the test now types なんにちごろつきますか.

### Post-review edits (language review round 1, no new Gemini run)
- Typed accepts widened as the review listed: window (送れますか, お願いできますか, 送りたいんです, この箱を, 実家まで, ゆうパックお願いします, 宅配便), contents (２本／二本 × 入っています／入ってます／入っております, reason tails), pay (送料は…, 先に払います, a プレゼントなので tail), the 着払い branch (着払いにしてください, 受け取る人が払います, 向こうに払ってもらいます), the meaning branch (元払いとは, 〜って？, どちらがいいですか), label_q (stems × tails incl. どんな意味／何の意味／何のこと／意味がわからないんですが, 逆さまって…), when (いつ頃, 予定／到着／配達 forms, 何日で, yes/no 明後日には／木曜日に／年内に, polite rising いつ着きます？). Plain いつ着く／いつ届く／何日に着く／何日に届く removed (curt to a clerk) and いつ着く is a reject test.
- pay now asks 送料は、元払いと着払い、どちらになさいますか (送料 taught on the main path) and pay_ok opens 元払いですね。かしこまりました。, asking for phone numbers too.
- Label: 電話 for both parties and 希望時間帯 (午前中, １２時～１４時 …); fill mentions the phone numbers.
- pay_slip: 贈り物で着払いは失礼だよね. when no longer repeats the こわれもの sticker. when_answer's note says 〜になります is common counter speech.

**Final review fixes (2026-12-12):** readings ゆうパック→ゆうぱっく (one word) plus authored gloss pin "Yu-Pack (Japan Post parcel service)"; JMdict has no entry, so the validator still warns, as for ダウンコート.
