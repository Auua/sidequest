# Review: day120-manual-update

prompt: content/REVIEWING.md · input: review/day120-manual-update.md

No Gemini in Build 18: the controller does the language review and records it with its decisions below.

## Author notes

- All lines authored. The three 手順書 lines (`doc_rules`, `doc_faq`, `doc_user`) are in plain written style (である; rules end in 〜こと), as a team manual; 鈴木さん polite; 部長 plain; the player polite-casual to 鈴木さん, keigo to 部長.
- Grammar: new g-kesshite-nai (vault "決して～ない (ei missaan nimessa)"): doc_rules (本番のデータベースは、決して直接変更しないこと; パスワードは、決してメールで送らないこと), suzuki_ok (決して直接変更しない). New g-no-da (vault "普通形のだ (selittava toteamus, kirjallinen)"): think (私たちなのだ), doc_user (受付の方なのである), close (書くものなのだ). Review g-de-aru (doc_faq: 選ぶからである). Note examples tatoeba:175927, 138774 (決して), 4788, 94005 (のだ), verbatim.
- Canon: the December outage (day 15: a staging settings file reached production; the 手順書's staging-file check, day 22); 鈴木さん's 申請書 handed in on Mon 29 Mar (day 117); 高橋さん already read the old 手順書 (day 114) — 部長 has him read the new version before Thursday; 田中先輩's manuals (she wrote the 予約システム's).
- Etiquette: mailing the test-server password (hedged: generally not sent by plain mail; companies have a set way, or people set their own). It comes right after she wrote rule 二, so 鈴木さん catches it.
- Typed `suzuki_test` (鈴木さん role-plays the new hire: may I change production directly when in a hurry?): prefix {∅, いいえ、, いえ、, いや、} × 39 cores (決して…ないで(ください)／こと／てはいけません, 直接変更しないでください, てはいけません／てはだめ(です), ちゃだめ／ちゃいけません forms, 急いでいる時でもだめです, check on staging first, 絶対(に)だめです, だめ(です), いけません, ダメ(です)) + a second grid (だめです、／いけません。 + a 決して or staging sentence) + bare いいえ／いえ. Probe with the real JMdict: 49 inputs, 40 natural answers all accepted (incl. kana, 駄目です, だめだよ, 急いでる時でもだめです), 9 rejected as intended (はい, はい、いいです, いいですよ, 大丈夫です, いいです, 変更してもいいです, ちょっとだけなら, わかりません, はい、変更してください).
- Pins: 本番 1523150/5 (production environment), 重なる 1335800/3 (occur at the same time), 守る 1327120/2 (abide by rules), 足す 1404700/2 (add something), 立場 1551710/2 (viewpoint). Readings: 二人 ふたり, 後から あとから, 方 かた (受付の方).
- Validate warnings kept: ステージング (no JMdict entry, as in day 3), せる (causative in 読ませたかった), お送り, ＣＣ.

## Claude review (2026-12-25)

Read in full; no changes. Set `review: ai-checked`.
