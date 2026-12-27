# Review: day221-research

prompt: content/REVIEWING.md · input: review/day221-research.md

No Gemini in Build 32: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; office 昼, Thu 8 July (ruling 5; rain, ruling 1). 23 nodes. No variants: the player is plain to 藤井さん and polite to 高橋さん with no gendered endings.
- Phase 3 facts as ruling 1 / controller rulings: 提案書 due 三十日 (Fri 30 July); 打ち合わせ with 松田さん 十四日（水）二時. Nothing is promised to the client: the memo only lists questions to ask on the 14th.
- Three fictional businesses: ひまわり歯科 (three steps), 美容室こもれび (five, with 「あと二つです」 at the top), ホテルしおさい (twelve, starting with 会員登録 → mail check → password → login). Pages are shown as → lists (circled numerals gave dictionary warnings); the test checks the counts.
- Slip: c_idea option 3 (pasting the three screens into the proposal) → fujii_slip (松田さん might think it's a screen we'd build) → c_idea_again (two options). Etiquette hedged: copyright, misleading the client; describe or sketch, note the source.
- 高橋さん (polite Kansai: 〜ましたわ) passes by: he gave up on that hotel's page halfway last year and phoned (shows the cost: calls to reception, cf. canon 215).
- Targets (all-profile nodes, no variants; checked by the test):
  - g-tochuu: fujii_hodo (途中で、自分が何を予約しているのか、忘れてしまうほど), fujii_timeout (新幹線の席を予約している途中で、時間切れ), memo (予約の途中でやめる人を、減らしたい), takahashi (予約の途中であきらめましたわ). New vs day7, day30, day55: giving up partway through an online form.
  - g-yori-mushiro: fujii_mushiro (大事なのは、ステップの数よりむしろ、次に何をすればいいか、すぐにわかること), memo (ステップの数よりむしろ、わかりやすさ). New vs day136.
  - g-hodo-degree: n_hotel (笑ってしまうほど長い), fujii_hodo (忘れてしまうほどですね). New vs day133.
- Typed q_steps (real dictionary, 45 probes): 十二／12／じゅうに with です, でした, ある／あります／ありました, も, 全部で, and the counters ステップ, 個, 画面, 段階, ページ — accepted; fillers and final ね／よ／だよ accepted. 十一, 十三, 十, 三つ, 五つ, 十二回, 十二つ, 十二ぐらい／くらい (the count is exact), 十二かな, たくさん, はい, わかりません — rejected.
- Pins: 時間切れ 1316000/2, 入力 1466850/2, 年配 1469090/2, ステップ 1070550/4, 途中 1582200/2, 不思議 1492570/2; glosses for the three business names, 会員登録, わかりやすさ. Merged readings 提案書, 美容室.
- Sources: authored.

## Claude review (2026-12-27)

Read in full. No changes. The three fictional pages and the 提案書メモ agree with the phase 3 dates (Fri 30 July, Wed 14 July 二時); 藤井さん's point about not pasting other companies' screens is a good slip. Set `review: ai-checked`.
