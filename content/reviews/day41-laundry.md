# Review: day41-laundry

## Author notes

Written by the implementer (Claude, Opus), 2026-12-23. No Gemini in Build 6; the controller adds the language review.

- Sources: all quest lines authored. Grammar-note examples from Tatoeba: g-dake-de 223174, 196245, 148905; g-you-desu 89870, 174516, 83551; g-mitai 80952, 194191, 4562071, 87150.
- Scene: Sat 9 Jan, 昼, away slot `coin-laundry` from the station (all profiles). Why she goes: her winter 毛布 doesn't fit her small home machine (day3-noise shows she has one). The instructions (document, Vだけで: スタートを押すだけで、乾燥まで全部終わります), the 両替機, someone's dry washing left in the only big machine (ようだ／みたい in her thought), the owner (an older woman, walk-on 店の人) comes out; typed target 誰かの洗濯物が残っているようです／みたいです (a plain statement branches to staff_plain, where the owner models ようですね); the owner keeps it (預かっておきます; 百円玉を入れるだけでいい); typed: reading the time aloud (七十分; 一時間くらい branches to time_rough); the wait (etiquette slip: shopping till evening); the family came back for their washing (ご家族のようでした); お日様みたいな匂い.
- Ruling 5: ようです (g-you-desu) and みたい (g-mitai, both the guess and the likeness) are taught here for every profile, including in a typed answer; day41-friends teaches them again for f-m.
- Choices: prices 標準 八百円／毛布 千円, 約六十分／約七十分 (typical of Japanese coin laundries); detergent automatic. The etiquette point is hedged (a few minutes late is normal).
- Pins: 回る 1604300 s1, 替える 1589780 s2, 預かる 1544970 s1, 乾く 1209650, 干す 1603510 s1, 並ぶ 1508380 s1, たつ 1251100 (経つ), だいぶ 1414920, 年配 1469090 s2, 台 1412560 s1, コインランドリー 1049890. Readings: コインランドリー merged; その間 そのあいだ, 台 だい, 方 かた (持ち主の方) fixed after export.
- Probe (real JMdict, /tmp/sidequest-day41-laundry, f-m and m-m): 81/81 as intended after two rounds (added 七十分 alone, 七十分って書いてあります, かかるんですね／ですか, and ようですが／けど forms). Rejected on purpose: はい, 洗濯物, こんにちは, 洗濯機が壊れているようです, 毛布を洗いたいです, 洗濯物が残っているそうです (hearsay is wrong here), 誰かの服が入っているみたいです (服 is not in the list; borderline); 六十分, 千円, 一時間, 一時間半, 七十分後 (how_long).
- validate warnings kept: 八百円, 六十分, 七十分, 十枚 (merged so they read right; not headwords).
- Length: 24 nodes; 28 teach words on the main path.

## Claude review (2026-12-23)

Read in full; no changes. Set `review: ai-checked`.
Note: 28 teach words (over ~20) accepted: the sign is a document and most are everyday laundry words.
