# Review: day200-post

prompt: content/REVIEWING.md · input: review/day200-post.md

No Gemini in Build 29: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; station away `post-office` 夕方 (ruling 5; D T). 21 nodes, 19 teach words; one variant (card: 息子からの for male players; it teaches the same target).
- The present is named only as 「父の日のプレゼント」 (agent C chooses it on day 197); the 品名 is written in narration without naming it, and the card says 使ってくれたら、うれしいな (fits a 扇子 as well as a hat or 甚平). The controller may name it after the merge.
- Choices for ruling 5: a little after 六時 (windows till 七時, canon 9); ticket 十五番, window 二番; the デパート paper bag can't go as it is → a ゆうパック box (small, 百円); the box must be closed before it is measured; the card (document) and 送り状 at the 記載台; 母's LINE (Mon): Saturday afternoon 母 and 父 go shopping, so morning; safety question (batteries, spray cans); size 六十, 送料 千三百円 to the 実家; Saturday 午前中 (typed); accepted 本日中 → Saturday morning, tomorrow would have meant Sunday; total 千四百円; receipt with the tracking number; LINE to 母 (still a secret from 父). The poster follows news 200 (postcards and letters from 1 October; parcels unchanged).
- Card wording: the plan suggested 「お父さんへの、ささやかなプレゼントです」; on a card addressed to 父 that reads like a label, so the card has 娘からの／息子からの、ささやかなプレゼントです, and への is on the clerk's お父様へのお荷物.
- Slip: c_safety option 3 (たぶん、大丈夫だと思います) → 局員 (中身を確かめてからでないと、お受けできない) → c_safety_again.
- Targets (all-profile): g-particle-no on clerk_box (お父様へのお荷物／ご実家までのお届け), card (娘からの／息子からの), n_form (実家までの送料), clerk_size (ご実家までの送料); g-chuu-juu on clerk_cutoff (土曜日の午前中, 本日中のお受付) and n_today (今日中に出せて); g-te-kara-de-nai-to on clerk_close (箱を閉じてからでないと、大きさが測れません), desk (カードを入れてからでないと、箱は閉じられない), and slip_safety (slip path only). New situations vs day87, day89, day107.
- Pins: 無理 1530970/5 (overdo it), 控え 1279050/3 (copy, receipt), 受付 1588060/2 (acceptance); ゆうパック, 送り状, 記載台 glossed. Readings: 午前中 ごぜんちゅう, 本日中 ほんじつちゅう, 今日中 きょうじゅう, 十月一日 じゅうがつついたち, the prices, 控え (base 控え), ゆうパック merged.
- validate warnings kept: 十月一日, 十五番, 千三百円, 千四百円, 本日中 (merged readings), ゆうパック, 記載台, 送り状 (glossed merged words), LINE, せる, お送り, 送れる, 測れる, お済み (forms; not taught).
- Sources: all authored.
- Probe (real JMdict, f-m): slot_q 47 inputs. Accepted: 土曜日（土曜）の午前中 with です／で／でお願いします／にお願いします／でお願いいたします／がいいです／でいいです／にします／にしてください／に届けてください／でお願いできますか／希望です／を希望します／でお願いしたいんですが, kana, 19日／十九日の午前中, 土曜日の午前／朝, 午前中 alone, はい、／じゃあ、／えっと、 in front, final ね, 〜、ありがとうございます. Branch b_other: 土曜日の午後, 日曜日（の午前中）, 父の日にお願いします, 特にありません, 指定なし, 土曜日の夕方, 十二時から十四時／12時から14時, 土曜日でお願いします (no slot), できるだけ早く. Rejected: はい, わかりました, 金曜日, いいえ, ありません. 0 unexpected.

## Claude review (2026-12-27)

Read in full; お父様へのお荷物／ご実家までの／娘からの (g-particle-no), 本日中／今日中／午前中 (g-chuu-juu), 閉じてからでないと／確かめてからでないと (g-te-kara-de-nai-to) natural; the present stays unnamed until the merge with C. No changes. Set `review: ai-checked`.

### Controller follow-up (2026-12-27)

Reconciled with day 197 (the 麦わら帽子 LL, wrapped, with the デパート's message card): the box is the large size (三百七十円), 百サイズ, 送料 千九百円, 二千二百七十円 in all; the player adds a short letter (not the card); 品名 「麦わら帽子」.
