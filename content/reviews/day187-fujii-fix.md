# Review: day187-fujii-fix

prompt: content/REVIEWING.md · input: review/day187-fujii-fix.md

No Gemini in Build 27: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; office 夕方 (ruling 6; C T). 21 nodes, 21 teach words; one variant (wow, male player: すごいじゃないか！).
- Choices for ruling 6: the bug is in the live 予約一覧 (phase 1): June's new weekday 九時／九時半 slots came out at the bottom because times were sorted as text; reported by 井上さん on Thu 3 June, forwarded by 松田さん (document node, の連絡がありました). 高橋さん gave it to 藤井さん alone; test first (canon 178), then a one-line fix; release Mon 7 June morning (no Friday-evening releases). Showroom hours canon (十時〜六時, every 三十分) kept; only the early slots are new.
- Slip: c_praise option 3 (一行だけ？ それで、午後ずっとかかったの？) → 高橋さん (Kansai): finding which line is the job → c_praise_again (two apologies).
- Targets: g-nakanaka-zehi on fujii_done (原因が、なかなか見つからなくて) and fujii_zehi (次も…ぜひ一人でやらせてください); g-deshou-q on suzuki (原因探し、大変だったでしょ？) and takahashi_review (テストが先にあったら…安心でしょう？); g-ja-nai-ka on wow (「すごいじゃない！」, male variant 「すごいじゃないか！」, both teach). Review: g-ga-s2 on mail (枠を増やしましたが、…). New situations vs day3/day144 (queue; tests that wouldn't pass), day19/21 (ハルト's guesses), day68 (田中先輩's encouragement).
- Pins: 枠 (gloss, booking slot), 九時台 (gloss), 予約一覧 (gloss, merged), 文字 1505390/1, つぶす 1433820/5 (use up time). Readings: 九時 くじ, 九時半 くじはん, 九時台 くじだい, 一行 いちぎょう, 六月四日 ろくがつよっか.
- validate warnings kept: 五時半, 九時半 (merged times), 予約一覧／九時台／枠 (glosses), 9, 30 (digit accepts), せる (やらせて／知らせて split).
- Sources: all authored (Tatoeba's すごいじゃない！ is the note's example; the line adds 初めての修正だよね, so authored).
- Probe (real JMdict, f-m): order_q 48 inputs: 九時半／くじはん／9時半／９時半／9:30／九時三十分／9時30分, with です／だね／かな／でしょう／じゃない／だと思う(います), の予約／のお客様／の枠, が一番上(です)／が上／が来る／が先／が最初, 朝の／一番早いから、 prefixes, fillers: all accepted; 十時, 10時, 六時, 18時, 九時, くじ, 9時, 十時半, わからない rejected; 九時半じゃないかな misses (not listed). 0 unexpected.

## Claude review (2026-12-27)

Read in full; the text-sort bug is plausible and test-first (canon 178); g-nakanaka-zehi, g-deshou-q (大変だったでしょ？／安心でしょう？) and g-ja-nai-ka (すごいじゃない／じゃないか in base and male variant) natural; 高橋さん's Monday release sensible. The test's 「六時」 could be read as 6 a.m. (then it would come first): 「十時、六時、九時半」 → 「十時、夕方の六時、九時半」 in fujii_cause, the test page and the hint (EN updated). Set `review: ai-checked`.
