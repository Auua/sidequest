# Review: day75-leave-early

prompt: content/REVIEWING.md · input: review/day75-leave-early.md

No Gemini in Build 11: the controller does the language review and records it with its decisions below.

## Author notes

- All lines authored (Tatoeba has no fitting short もんだから line for the office). All profiles; f-m variants for think, reason, bucho_reason and close (the 生チョコ; others: city hall before 五時十五分 for the PIN reset).
- Grammar: new g-mon-dakara (vault "もの・もんだから (perusteleva syy)"): casual もんだから in suzuki_wow, tanaka_diet, suzuki_yay; the reason options to 部長 use the polite もので. Review g-sasete-moraemasen-ka in think (帰らせてもらえないか) and typed in ask_q; g-to-ii-tara-ii in the f-m-only whisper.
- Flags: office_choco (bar → open_bar; assorted or unset → open_assorted); tanaka_knows = yes → tanaka_wink (f-m only; unset/no skip it).
- Etiquette: only posting "I'll leave at five" in the team chat instead of asking 部長 in person (hedged: some workplaces use chat or an attendance system).
- Choices: 部長 does not ask the f-m reason; she says 外せない用事 / 明日大事な用事 (もので), not the chocolate.
- Pins: 包む (つつむ, not くるむ), 割る sense 3, 目がない sense 1, 楽しみ sense 2, 任せる, 例の sense 2, 応援 sense 2, 本番 sense 1, 紙袋, ご両親, 再設定; 生チョコ authored gloss (JMdict's mentions liquor). Readings merge 目がない, 目の前, 寒の戻り, ご両親, 板チョコ.
- Probe (real JMdict, /tmp/sidequest-day75): ask_q 41 inputs (25 polite request / permission forms incl. digits, kana and 頂けませんか → bucho_ok; 6 time-less requests → ask_when; 10 rejected: 五時に帰ります, casual 帰らせて／帰っていい？, other hours, はい), bye_q 23 (16 accepted, 7 rejected incl. お疲れ様でした alone, お先に失礼しました): 64/64 as intended.

## Claude review (2026-12-24)

- `open`: 「家の冷蔵庫に入れておいたチョコを、デパートの紙袋から出した」 → 「今朝、家から持ってきたチョコを、…」 (the box was kept at home; it is taken out of its bag at the office).
Set `review: ai-checked`.

- Controller (after merging days 73–74): f-m `close` — the ingredients were bought Thursday (day74-errands), so 「スーパーで…買って帰ろう」 → 「チョコと生クリームは、木曜日に買ってある。まっすぐ帰ろう。」
