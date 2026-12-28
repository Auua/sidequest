# Review: day240-mitsumori

prompt: content/REVIEWING.md · input: review/day240-mitsumori.md

No Gemini in Build 35: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; office 昼, Tue 27 July (ruling 3; D C; news 240 not used). 22 nodes, no variants.
- **Story (rulings 1, 3; Review Focus 1, 5):** the 見積書 on the company template with the figures set on day 239 (開発費 二百八十万円（税別）, 保守 月三万円（税別）) and the schedule as in the 提案書, marked （予定）. The document gives only the ruling's numbers plus today's date (七月二十七日); the test checks every numeral in it. 部長 is in a meeting until 五時, approves both documents at 五時, and the player mails 提案書 and 見積書 (PDF) to 松田さん at 五時半 — three days before Fri 30 July. 部長: now wait for their answer; promise nothing. Nothing is promised in the mail either (ご検討のほど).
- **Written style:** the 見積書 is a formal document (【御見積書】, 御中, 件名：, 下記のとおり、お見積もり申し上げます, ・ items, ご不明な点がございましたら、お気軽にお問い合わせください) — no です／ます sentences, consistent throughout. The mail is business keigo (いつもお世話になっております, でございます, お送りいたします, ご確認ください, お伝えください, ご検討のほど), modelled on the earlier 森様 mail (day 176).
- **藤井さん** has never written a 見積書: 「ございましたら」 isn't everyday speech; the player explains (both fine); she notes that ご確認ください is the polite 確認してください.
- **Slip:** c_send option 3 (send before 部長 has seen it; show him afterwards) → takahashi_slip (部長 said he looks first; it's a money document) → c_send_again (two options). Hedged etiquette note.
- **Targets** (all-profile nodes, no variants; the test checks every profile):
  - g-go-kango: mitsumori (ご提案, ご不明な点), fujii_ok (ご確認ください), mail (ご提案, ご確認, ご検討).
  - g-gozaimasu: mitsumori (ございましたら), fujii_look (「ご不明な点がございましたら」って), mail (青葉システムの{player}でございます; ございましたら).
  - g-o-kudasai: mitsumori (お問い合わせください), fujii_ok (ご確認ください), mail (ご確認ください, よろしくお伝えください).
  - New vs day29 (a phone call) and day154 (an announcement at a match), day62 (a hairdresser): written business documents.
- Pins: 見積書 1259800, 御中 1270530, 下記 1184690, 保守 1513750/1, 不明 1495060/1, 問い合わせ 1598590, 添付 1440880, 検討 1258000, 先方 1388600/1, 送付 1402840, 線 1391780/1, ふだん 1497180/2 (usually; JMdict's first ふだん is 不断); glosses 御見積書, お見積もり, 税別, 共有フォルダ, ひな形. Readings: 一行 いちぎょう, 二十七日 にじゅうしちにち, 御見積書 おみつもりしょ, the company names, the amounts and times.
- validate warnings kept: glossed words (ひな形, 共有フォルダ, 税別), merged names/amounts/dates/times, PDF, お送り (humble お〜いたす, not taught).
- No typed node, so no answer probe. Sources: authored.

## Claude review (2026-12-28)

Read in full. No changes. The 見積書 and the mail keep one written register; sent at 五時半 after 部長's check, three days early. Set `review: ai-checked`.
