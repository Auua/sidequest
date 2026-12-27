# Review: day191-matsuda-mail

prompt: content/REVIEWING.md · input: review/day191-matsuda-mail.md

No Gemini in Build 28: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; office 昼 (ruling 3; D T). 19 nodes, 20 teach words; no variants (no first person in speech).
- Choices for ruling 3: the mail is about the input screen's button colours (not row colours). The player proposes 保存 in 大川商事's green (their colour, canon 52) and 取り消し in grey, asks for 井上様's view, and proposes 井上さん's look at the screen on the test environment on 十六日（水）の午後 (test week 14–18 June). 松田さん replies at 三時: green is fine; 井上 says grey looks unpressable, so 取り消し in orange (どうでしょうか); red stays for the notice (canon 185); 十六日 from 二時 井上 is at reception. 高橋さん: orange is fine, though next to red it looks a bit alike (a possible hook for day 194's 「赤じゃありません、オレンジです」). The player hands round the day-190 塩あめ.
- Slip: c_name option 3 (「井上にも、ご意見を…」, copying 松田さん's in-house 井上) → 高橋さん: that's 呼び捨て from our side; 井上様 → c_name_again (the two 様 forms).
- Target g-wa-dou-deshou-ka: mail (保存ボタンの色は、御社の緑はどうでしょうか), fujii_ask (どうして「緑にします」って書かないで、「緑はどうでしょうか」なんですか？), reply (取り消しボタンは…オレンジはどうでしょうか), plus soften / decide on the two branches. The date uses いかがでしょうか (the note's politer form; not taught there). Review: g-naide on fujii_ask (書かないで). New situations vs day52 (the demo: 祝日の予約／金曜日の午前中).
- Pins: 取り消し 1599050/1 (merged), 保存 1513940/2, 戻る 1535880/2, 通じる 1432880/3, 結構 1254760/2, 避ける 1583260/2. Readings: 口 くち (kuromoji ぐち), 様 さま ({player}様: kuromoji よう), 水 すい (（水） the weekday), 十六日, 十二時半.
- validate warnings kept: 青葉システム (company name), 伺える／押せる (potential forms), せる (させて split), 十二時半 (merged), CC.
- Sources: all authored.
- Probe (real JMdict, f-m): mail_q 43 inputs: 緑(色)は／で／では + どうでしょうか／いかがでしょうか, にしてはどう(いかが)でしょうか, にしたいのですが（んですが）、いかがでしょうか, を考えております(います)が、…, がいいと思う(います)のですが…, でよろしいでしょうか, はいかがですか, 御社の／大川商事様の／保存ボタンの色は、 prefixes, kana: accepted. Branch 1 (soften): 緑はどうですか／でどうですか／はどう？／でいいですか. Branch 2 (decide): 緑にします／にしました／です／でお願いします／にさせていただきます／にいたします／をおすすめします／を(ご)提案します. Rejected: 赤／青／紺色／灰色／オレンジはどうでしょうか (the scene wants green), bare 緑, わかりません, 緑でもよろしいでしょうか (missed; rare). 0 unexpected.

## Claude review (2026-12-27)

Read in full; the 井上様 slip is a good keigo point; the double は in 「保存ボタンの色は、御社の緑はどうでしょうか」 → 「保存ボタンの色ですが、…」 (draft, prompt, prefixes). Set `review: ai-checked`.
