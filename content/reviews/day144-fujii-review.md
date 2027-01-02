# Review: day144-fujii-review

prompt: content/REVIEWING.md · input: review/day144-fujii-review.md

No Gemini in Build 21: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles, office 昼 (ruling 5; C T). 藤井さん's first code review of the player's waiting-list mail code (ordered on day 141). She finds a real bug (a customer who left the waiting list still gets the mail) and a missing empty-list test. 20 nodes, 21 teach words.
- Targets, all three here because the evening quests are profile-split; every path:
  - g-tewa-ikenai: f_rule (本番のデータで試してはいけない; the manual's rule 一 from day 120, in 藤井さん's words), f_comment (コメントを書いてもいいですか, the typed permission). New situation vs day1-morning's rubbish rule.
  - g-tara-ta: f_found (キャンセルを一件入れてみたら……メールが届いていた), look (画面を見てみたら、本当だった), try (空のリストで動かしてみたら、赤いエラーが出た).
  - g-nakanaka-zehi: f_relief (なかなか決められなくて), close (なかなか通らなかった), t_good (ぜひ見てあげてください), f_bye (ぜひ、もう一度見させてください). Option 2 of react says なかなかいい指摘 (positive なかなか, to a junior: fine; the note's caution is about superiors).
  - Review: g-te-naide (look: 状態を確かめないで…送っている).
- Etiquette: react option 3 (取り消す人なんて、ほとんどいないから、大丈夫ですよ) → react_slip → react_again (two).
- Typed: f_comment (どうぞ／いいですよ／書いてもいいですよ／書いてください／お願いします／もちろんです…; a prefix grid of はい／もちろん／ええ and a second short grid of はい). A bare はい, だめです and 書かないでください are rejected (a reviewer asking to comment is not refused in this scene). Probe with the real JMdict: 43 answers, 0 mismatches after adding いいよ, どうぞどうぞ, ぜひ, お願いいたします, 助かります and the ありがとうございます forms.
- Pins: 本番 1523150/5 (production environment, as elsewhere), 試しに 2826921 (merged reading ためしに), 空 1245280/1 (から), 通る 1433030/8 (pass a test), 外す 1203270/2 (exclude).
- validate warnings kept: ステージング (not in JMdict), 本当は (hint), させる／せる (見させて split).
- Sources: all authored.

## Claude review (2026-12-25)

Read in full; no changes. Set `review: ai-checked`.
