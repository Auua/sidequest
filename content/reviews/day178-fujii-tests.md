# Review: day178-fujii-tests

prompt: content/REVIEWING.md · input: review/day178-fujii-tests.md

No Gemini in Build 26: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; office 昼 (ruling 4; C T). 22 nodes, 15 teach words, no variants (the player speaks plain to 藤井さん with no first person).
- Choices made for ruling 4: 藤井さん's list has three tests for the waiting count on reception's 予約一覧: (1) three waiting → 「待ち　３人」; (2) one of the three declines by mail (辞退) → typed 二人; (3) nobody waiting → 「待ち　０人」 or nothing? Left open: 高橋さん sends it to 井上さん on tomorrow's video call (answered in day179-notebook-screen: nothing). Two tests written; both fail (red) because the feature does not exist; turning them green is the June build's job (build 7–11 June). Test customers 「テスト一郎さん」「テスト花子さん」.
- 高橋さん (Kansai): こういうのを「テストファースト」と言います; in 大阪 they said it every day (言うてました).
- Slip: c_data option 3 (本物のほうが確かだし、少しだけなら、いいんじゃない？) → 高橋さん: あきません; the data is 大川商事's → c_data_again (the two right answers, with ごめん).
- Targets: g-to-iimasu on takahashi_first (「テストファースト」と言います) and fujii_said (高橋さんが、…はっきりすると言ったので, to 鈴木さん: plain-form reported speech); g-tewa-ikenai on fujii_data (本番の予約を、テストに使ってもいいですか) and fujii_memo (本番のデータは、テストに使ってはいけない。テスト用のデータなら、使ってもいい). New situations vs day1 (rubbish), day144 (手順書), day24 (standup), day123 (先輩's words).
- Pins: 人数 1580700/1, 辞退 1318990, 先に 1387280/2 (merged), 書き始める 2527600/1 (merged 書き始め), 通る 1433030/8, 落ちる 1548550/8 (a test fails), 確か 1596930/2. Readings 書け／書ける → base 書く. validate warnings kept: 予約一覧 (merged, gloss), ０人, 2 (digit accept).
- Sources: all authored (no Tatoeba sentence fits a test-first scene).
- Probe (real JMdict, f-m and m-m): count_q 46 inputs (二人／ふたり／2人／２人, です／だね／かな／でしょう／と出る／になる／と思う／じゃない, 待ち二人, 残り二人, 二名／2名, with reasons 一人辞退したから、 etc., fillers): all accepted; 三人, 3人, 一人, ゼロ, ０人, 二, 二つ, わからない rejected. 92 checks, 0 unexpected.

## Claude review (2026-12-27)

Read in full; テストファースト and the test-data rule (てはいけない／てもいい) natural and tied to canon day 170; 高橋さん's Kansai good. No changes. Set `review: ai-checked`.
