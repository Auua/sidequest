# Review: day58-bank

prompt: content/REVIEWING.md · input: review/day58-bank.md

No Gemini in Build 9 (Anna): the controller does the language review and records it with its decisions below.

## Author notes

Written by the implementer (Claude, agent C), 2026-12-24. All lines `source: authored`; the new grammar note's examples are Tatoeba sentences (g-wa-ga-wa: 84634, 10989337, 10472598). Readings read line by line in the export; popup senses checked in the `(teach)` rows with the real JMdict.

- Scene: Tue 26 Jan, 駅前の銀行 (station away `bank`, 昼), all profiles (D T). Ruling 2: the second errand of her 午後休 (after city hall, out at 一時半; bank at 一時四十五分, counter until 三時, out at 二時半). Why: she moved here last autumn (3 Oct 2026, the day58-city-hall certificate) and never told the bank; last week a bank letter came forwarded (転送) from the old address. Only the address changes: her phone number is unchanged (day 48 changed only the plan), so the form's phone line stays blank. `phone_plan` is not read.
- Bank procedure (kept plausible, not one real bank's rules): passbook, registered seal (お届け印) and ID asked; she forgot the passbook; the staff checks whether the cash card will do (かどうか) — it does today, the seal is required. She brought two seals (black and red) and can't remember which is registered — a common real situation; the staff checks: the black one. Then the staff offers a monthly savings plan (積み立て); she declines.
- Grammar: new g-wa-ga-wa (vault "Nは～が、Nは～ (kontrastin は)"): staff_card (印鑑とマイナンバーカードはございますが、通帳は…), staff_ok (通帳は今日はなくても大丈夫ですが、お届け印は必要です), close (住民票はかばんの中にあるが、通帳はまだ家だ); typed items_q. Review: g-te-moraemasen-ka (typed ask_q; ask_ok, ask_plain), g-kadouka (staff_check 変更できるかどうか; ask_plain お届け印かどうか). ask_ok says どちらがお届け印か (with a question word, か alone, as g-kadouka says); ask_q accepts both forms.
- Branches (R15): items_q — the contrast (印鑑は〜が、通帳は〜, also trailing off at 通帳は……) → staff_card; a reply without it (通帳を忘れました, 通帳がありません, a bare 通帳は忘れました) → items_plain, where the staff asks for the seal and ID and she shows them (items_show), rejoining at staff_card. ask_q — ていただけませんか／てもらえませんか／ないでしょうか／ていただけますか → ask_ok; a plain request (確認してください, 確認をお願いします, 確認をお願いできますか) → ask_plain, whose hint suggests the softer form.
- Etiquette slip (decline): 興味ないです to a salesperson's offer can sound cold (hedged); decline_again offers the two soft declines. Different from day 48's はい、結構です slip.
- Pins: お届け印／届け印 2849442 (merged reading おとどけいん), 転送 s1, 押す s3 (to affix a seal), 用紙 s1, 積み立てる 1382960. Readings: 預け入れ あずけいれ (あづけ otherwise), 方 ほう (noun only: 黒い方), 午後休, clock times, merged katakana words. Kept warnings: listed in the header.
- Probes (real JMdict, /tmp/sidequest-w9c, not committed): 89 probes on purpose_q (22), items_q (36), ask_q (31), wrong ones included. First run 78/89 (住所変更したいんですけど, 住所変更をしたいです, お願いできますか, 持ってきてますが, 忘れてきました, はんこ, 本人確認書類, ませんでしょうか, 教えていただけませんか, 届出印かどうか, どちらか missed); all added; final 89/89.
- Length: 25 nodes (1 end); 14 teach words on all paths together (13 on one path).

## Decisions

(controller's language review)

## Claude review (2026-12-24)

- `staff_card`: 「印鑑とマイナンバーカードはございますが」 → 「…はお持ちですが」 (ございます is humble/polite for the speaker's side; the customer's things take お持ちです).
Set `review: ai-checked`.
