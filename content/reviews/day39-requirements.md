# Review: day39-requirements

## Author notes

Written by the implementer (Claude, Opus), 2026-12-23. No Gemini in Build 6; the controller adds the language review.

- Sources: all quest lines authored. Grammar-note examples: g-baai-wa tatoeba:81179, 123963, 163283; g-ni-tsuite tatoeba:160389, 183046, 140297; g-sou-desu-denbun tatoeba:2458766, 145166, 229508.
- Scene: Thu 7 Jan (七草), office. She made the 七草がゆ that morning (day38-nanakusa). 小林さん's 要望 mail (document; 件名 …ご要望について, …についてのご要望, 満席の場合は, 完了した場合は, 森によると…増えるそうです): bookings every 三十分 午前十時–午後六時; full → show other free times; completion → confirmation mail; changes/cancellations on the web until 午後五時 the day before; Wednesdays the showroom's 定休日; 森課長: more visitors from spring, ready for the March new-product launch. 田中先輩 asks what 満席 means for the screen (typed), then raises customers with no email address; she replies to 小林さん (etiquette slip: メール見ました！) with the 場合は question (typed; a correct たら／お客様は question branches to ask_plain, where 田中先輩 models 場合は); 小林さん's answer (phone number, the showroom confirms by phone); 部長 asks what the mail said (typed 伝聞 target; と書いてありました／とのことです／おっしゃっていました／らしい branch to relay_plain, where 部長 says it back with そうだ); 田中先輩 proposes drafting the screens by tomorrow.
- Ruling 5: 伝聞そうです is taught here for all profiles (mail, relay_plain, buchou_reply, the typed relay); day39-friends-invite (f-m) drills it again.
- Choices: the March new-product launch and the Wednesday 定休日 are new canon; the delivery date (二月二十六日) is unchanged. 小林さん calls his boss 森 in the mail (uchi/soto).
- Pins: 件名 s2 (email subject), 表示 s2, 入力 s2, 以下 s3, 完了 s1, 案 1154770 s1, 新商品 2840724, 空き s3 (free time), 集中 s2. Readings: 様 さま (after {player} it read よう), 二人 ふたり, 形 かたち, 定休日 merged, clock times merged.
- Probe (real JMdict, /tmp/sidequest-day39-requirements, f-m and m-m): 78/78 after one round (added 場合 without は, どうすればよいでしょうか／どうしたらよろしいですか, って書いてあります). Rejected on purpose: はい, 表示します, 満席です, 予約できません, 空いている時間を見せる (q_baai); はい, どうしますか, メールアドレスがありません (ask_mail); はい, 要望が来ました, 春からお客様が増えそうです (the appearance そう: wrong meaning), お客様が増えます, 特にありません (relay).
- validate warnings kept: 午前十時, 午後六時, 午後五時 (merged), 送れる, せる (potential, causative).
- Length: 19 nodes; 12 teach words.

## Claude review (2026-12-23)

Read in full; no changes. Set `review: ai-checked`.
