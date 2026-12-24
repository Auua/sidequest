# Review: day86-booking

prompt: content/REVIEWING.md · input: review/day86-booking.md

No Gemini in Build 13: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles, home 昼 on 天皇誕生日 (Tue 23 Feb; ruling 2; T C). She phones まるや (izakaya-staff) to book the 個室 for thirteen, Fri 5 Mar 19:00. 25 nodes, 14 teach words (many phone words were taught on day 53; this one leans on the review grammar).
- Sources: all authored; no Tatoeba sentence fitted the phone booking. Modelled on day53-ryokan-call's shape without reusing its lines (different opening, the course question, the numbers question, a hang-up slip instead of a casual-opening slip).
- Grammar (review only; the day's targets are in day86-cinema / day86-taxi): g-o-suru (her typed course_q 確認して、またお電話します; staff_hold お取りしておきます; staff_end and staff_back お待ちしております; callback 先ほどお電話した); g-baai-wa (her typed change_q 人数が変わった場合は; staff_rules キャンセルの場合は、前日までに).
- New canon: まるや's party courses (料理だけ ¥3,500 / 飲み放題付き 2 hours ¥4,500, soft drinks included / 特選 ¥6,000; 個室 for ten or more; phone bookings from 十一時); the course is the ¥4,500 one on every path: 13 × 4,500 = ¥58,500 vs twelve paying ¥5,000 = ¥60,000 (¥1,500 over; 中村さん's LINE does the sum on the check-first path). Rules: changes in numbers by two days before, cancellation by the day before, on-the-day cancellation charged the course price. 西村さん hasn't been asked yet (why she asks about numbers). Tomorrow she mails the invitation.
- Flag `maruya_course_call` = later (she said she'd check: room held, course due three days before; LINE from 中村さん; she called back) | now (decided the ¥4,500 course in the first call). Set and read inside the quest only.
- Etiquette: hanging up straight away without a word; hangup_after is her own afterthought (the call is over, so no retry choice).
- Typed: book_q (date × time × 十三人／十三名 × 予約したい／お願いしたい, a prefix × core grid); course_q (確認して…お電話します family; R15 branches: the ¥4,500 course → course_now, the other two → course_think → staff_hold); change_q (場合は／たら／時は, 減った／増えた, いつまでに). Probe: 78/79 as intended. **Engine gap:** a typed 13名 is not credited against 十三名 when mixed with other digits (3月5日、19時から13名で…), even without the readings merge; I listed some 13名 cores explicitly (they work with kanji dates) and left the all-digits form as a known miss.
- Pins: 人数 1580700 (にんずう), 承る sense 2, 個室 sense 2, 少々 sense 2, 案内 sense 2; readings 様 さま, 先ほど, お待ち／お取り (bases), 書き足し (base 書き足す), prices/times/counts.
- Kept warnings: merged prices/times/counts (二時間 etc., read right), "12" (the digit cores in book_q).

## Claude review (2026-12-24)

Read in full; no changes. Set `review: ai-checked`.
