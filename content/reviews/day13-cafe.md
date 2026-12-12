# AI cross-check: day13-cafe

prompt: content/REVIEWING.md · input: review/day13-cafe.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

## Gemini run 2026-12-12 (gemini-3.8-flash)

(no findings)

## Decisions

- 2026-12-12 run: Gemini returned no findings; nothing to decide.

### Edits before the Gemini run (author's own read)
- Readings fixed from the export: 二人 (ににん → ふたり), 一人 (いちにん → ひとり), 待っている間 (ま → あいだ), 日に当たって (にち → ひ), 来られる (きたられる → こられる, merged as in day5-bonenkai-signup); S／M／L read えす／えむ／える; the menu prices merged with 円 so each reads as one amount.
- Sense pins from the (teach) rows: アイス sense 4 ("cold; iced"), 平気 sense 2 ("all right; fine"), 会計 sense 2 ("bill, check", as in day1-konbini), 返却口 sense 2 ("tray return station", not the vending-machine coin slot), 寄る sense 3 (as in day6-train).
- 渡す dropped from the teach list: お渡しします is one kuromoji token, so 渡す is not a token of the text (R22); left untaught.
- paid_ic: first draft compared with the konbini's cash-only bill, but on day13-konbini-bills' cash path she never learns that, so the line now says only that card payment saves digging out coins.
- outside: the konbini quest (after its language-review fixes) already ends with 滑らないように、ゆっくり帰ろう; the cafe now ends with 月曜日からは、また仕事だ (day12-slack canon) instead of repeating it.
- Typed accepts probed with the real dictionary (scratchpad probe18b.mts, ~90 answers): every drink × ホット／アイス × S／M／L on the menu is orderable, as a drink alone, drink + temperature, drink + size, or a full order (size first too); アイスティー／ホットティー count as 紅茶; 温かいの／あったかいの／冷たいの for the temperature; 真ん中／一番小さい／一番大きい for the size. Intended rejects: はい at order／ask_temp／ask_size, a size or temperature alone at order, いいえ alone at ask_here. 普通のサイズで is rejected (the menu has no 普通 size).

### Edits after the language review (2026-12-12, no new Gemini run)
- I1: order grids regenerated from one factorisation (scratchpad q18b/gen.py). Openers {'' じゃあ えっと あ あの すみません} on drink-only and drink+temperature orders, '' and じゃあ on drink+size, none on temperature+size orders: a grid has two factors, and the order node stays at ~7.9k answers. Size tails: のS／のSサイズ × {'' で でお願いします をください をお願いします ください お願いします}, and をS／をSサイズ／、S／、Sサイズ × {で でお願いします でください}. Size first ({S}の／{S}サイズの + drink) works on every branch. ask_temp takes ホット／アイス + size (ホットのMサイズでお願いします → ask_here). ask_temp_sized takes a repeated size (アイスのMで → iced_b). ホットブレンド dropped (not a natural phrase). The reviewer's rejects all pass now, with the right routing (probe18b.mts and probe18br.mts); they are in the test.
- M2: ask_temp／ask_temp_sized take 温かい方／冷たい方／ホットの方／アイスの方 (+ あったかい方) and ホット、お願いします. M3: ask_size takes スモール／ミディアム／ラージ（サイズ） and Mサイズで大丈夫です. M4: ask_here: {店内, ここ, 中} × {で, でお願いします, で飲みます, で飲んでいきます, でいただきます}, plus イートインで（お願いします）.
- M5: pay → お会計は、こちらになります。お支払い方法は、いかがなさいますか？ The options are now 交通系ICでお願いします。／現金でお願いします。, and paid_ic narrates the touch. M6: paid_cash is narrated (千円札を出して、おつりとレシートを受け取った), with no amount. M7: recv_iced → ストローとガムシロップは、あちらにございます. M8: YAML comment on iced_b. M9: header says the carry is taught on q_her and q_her2. M10: seat → マスクを外して、窓の外を見ると.
- Also: order E gets 一つ／一つお願いします (コーヒーひとつ, カフェラテ1つ).
- Not done (optional): 11, the tax note on the menu (it would raise a take-out price question the scene doesn't use); 12, the 会計 pin (kept s2 as the reviewer suggests); 13, q_him2 (kept 席空いてる？, which carries the grammar).
- Remaining rejects, all intended: はい at order／ask_temp／ask_size; a size or temperature alone at order; ホットがいい (too casual to a clerk); 普通（のサイズ）で (no such size); answers with two sentences; カフェオレ (not on the menu).

### Fix round 2 (re-review, 2026-12-12, no new Gemini run)
- Opener grids removed: the matcher now strips leading fillers (engine task 2d, 214e23f), so the order, ask_temp, ask_size and ask_here grids no longer list あ、えっと、あの、じゃあ、すみません、. ask_here keeps はい、 and the take-out branch keeps いいえ、／いえ、, because those carry meaning. The order node drops from ~7.9k to ~5.6k answers.
- Sized endings のS／のSサイズ now also take にします／がいいです／でください (カフェラテのMにします, ホットのカフェラテのMがいいです, ラテのSでください).
- Header Registers comment: お預かりいたします (no longer said, since paid_cash is narrated) replaced with いかがなさいますか, お越しくださいませ.
