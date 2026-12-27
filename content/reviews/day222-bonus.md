# Review: day222-bonus

prompt: content/REVIEWING.md · input: review/day222-bonus.md

No Gemini in Build 32: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; office 昼, Fri 9 July (ruling 6; grey and humid, ruling 1; news 222). 21 nodes; D C (no typed node). No variants (the player is polite to everyone here).
- The 明細 (document, written style; digits as on a real payslip): 支給額 450,000円; 健康保険 22,500円 (5%, employee half of a ~10% rate), 厚生年金 41,175円 (9.15%), 雇用保険 2,475円 (0.55%), 所得税 23,514円 (6.126% of 383,850円, the bonus withholding rate for a monthly salary of about 三十万 after social insurance); 控除合計 89,664円; 差引支給額 360,336円. Plausible for a developer in her fourth or fifth year; no real company. The test checks the sums.
- 鈴木さん (second year): last summer, just after joining, only a token amount (common for new hires); he didn't look closely at the winter one. His figures are never shown. 藤井さん's first bonus is small; her joy is the point.
- Slip: c_explain option 3 (asking 鈴木さん how much he got, and to see it) → takahashi_slip (金額は聞かんのが、まあ、お約束ですわ) → c_explain_again. Etiquette hedged ("many workplaces"). The two good options are both true: health insurance and pension are paid half and half (労使折半); the tax rate on a bonus is set by last month's salary.
- Tonight (controller ruling): まるや at 七時, 高橋さん pays the first round; 藤井さん packs (the first 新幹線 after 七時 tomorrow); 部長 has a family promise. 部長 also reminds the player of the 提案書 due on the 30th.
- Targets (all-profile nodes, no variants; checked by the test):
  - g-zo: buchou (見られるぞ／頼んだぞ — 部長 to his team), takahashi_zo (よっしゃ、来月からも、がんばるぞ — to himself), buchou_no (楽しんでくるんだぞ). New vs day135 (the bike shop's warnings).
  - g-anmari-kara: suzuki_shock (あんまり引かれているから、最初、計算がまちがっているのかと思いました), fujii_first (あんまりうれしかったから、さっき、母にLINEしちゃいました). New vs day126.
  - g-kurai-da: takahashi_kurai (明細を見て、泣きたいくらいでしたわ), fujii_first (本当は、電話したいくらいです). New vs day139.
- Pins: 明細 1532440/3, 引く 1169250/10, 頼む 1548370/3, 一杯 1165670/2; glosses 支給日, 支給額, 差引支給額, 控除合計, 厚生年金 (JMdict's "welfare pension" is misleading). Merged readings 健康保険, 厚生年金, 所得税, 一杯, 九万円.
- Sources: authored.

## Claude review (2026-12-27)

Read in full. No changes. The 明細 sums are right (控除 89,664円, 差引 360,336円; 厚生年金 9.15%, 雇用保険 0.55%); the bonus tax set by last month's salary is correct. Half-width digits kept on purpose. Set `review: ai-checked`.
