# Review: day66-setsubun-office

prompt: content/REVIEWING.md · input: review/day66-setsubun-office.md

No Gemini in Build 10: the controller does the language review and records it with its decisions below.

## Author notes

- All lines authored (office small talk). Grammar note examples are Tatoeba (g-to-iwarete-iru: 77448, 110460, 120981; g-n-wo-shimasu: 83008, 84597, 86612). Customs checked against common knowledge: 福豆 are roasted soybeans; eat 年の数 (or one more, from 数え年); 恵方巻 eaten facing the 恵方 in silence.
- Ruling 3: no 恵方巻 at the office (tanaka_no says so outright); the player collects hers tonight (day66-ehomaki-pickup).
- と言われている (the coverage map's day66-ehomaki-office row, renamed by ruling 3): tanaka_custom, tanaka_plus, suzuki_learn; typed in explain_q. Nをする is reviewed in tonight_ok (豆まきをする, 鬼をする), set up for day66-mamemaki.
- New canon: 鈴木さん is 23 (二十三個). 中島さん's invitation happened this morning at the 資源ゴミ (3 Feb is the first Wednesday: 資源ゴミ 第１・第３水, day 1).
- Vault ids could not be checked here (VAULT_DIR not set in this worktree): "普通形と言われている (sanotaan etta, yleinen kasitys)" and "Nをします (substantiivi + します)" are copied from the brief; the real vault ids may have ä/ö.
- explain_q: the target (…と言われています) plus plain how-to replies (恵方を向いて、黙って食べるんです) in one list — both answer 鈴木さん's question, so no branch. Rejected: はい, 北北西です, 予約してあります, 今夜食べます, 恵方巻を食べます, 切って食べるんです.
- Pins: 豆まき sense 2 (the Setsubun ceremony, not sowing), いっぱい sense 3 (full); 年の数 authored gloss.
- Probe (real JMdict, /tmp/sidequest-w10d/probe.mts): explain_q 44 answers, 44/44 as intended.

## Claude review (2026-12-24)

- `tanaka_no`: dropped the closing 「{player}さんは、今夜恵方巻？」 — the player never answers it (鈴木さん speaks next).
Set `review: ai-checked`.
