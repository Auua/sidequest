# Review: day29-shigoto-osame

prompt: content/REVIEWING.md · input: review/day29-shigoto-osame.md

No Gemini in Build 4 (Anna, 2026-12-23): the controller does the language review and records it with its decisions below.

## Author notes

Written by the implementer (Claude, agent G), 2026-12-23. All lines `source: authored`; grammar-note examples are Tatoeba (ids in the note comments). 29 nodes, all profiles, no flags read or set.

- Sources and style: standard business-phone keigo (company name first; お世話になっております; 少々お待ちください; 申し訳ございません、山本はただいま会議中でございます／席を外しております; さようでございますか; 〜とお伝えください; 〜様でよろしいでしょうか; 良いお年をお迎えください), checked against Tatoeba (少々お待ち下さい 146657, よろしくお伝えください 141747, よいお年をお迎えください 4801264, 交換台でございます 174190). 部長's closing words are a formal team address (ご協力いただいて, ご家族とゆっくりお過ごしください); colleagues stay in ordinary polite speech (ruling 7).
- Invented names (new canon): her company 青葉システム, the client 大川商事 (小林さん, male). No existing canon named either.
- Grammar: g-o-kudasai (hold, client_msg, client_bye, buchou_speech), g-go-kango (client_hello ご挨拶, client_more ご連絡, suzuki ご指導, buchou_speech ご家族), g-gozaimasu (pickup, client_hello, client_msg, confirm_side, client_bye); vault ids as in the coverage map (validate passes with VAULT_DIR). Review: g-go-itadaku (buchou_speech), g-to-itte-imashita (buchou_reply; buchou_back accepts と言っていました／とおっしゃっていました).
- Etiquette slips: pickup (もしもし、どちら様でしょうか → pickup_again) and tell_out (山本部長は…会議中でいらっしゃいます, uchi/soto → tell_again). Notes are hedged (ことが多いようです／ふつうのビジネスのルール). Option `en` doesn't give the slip away.
- Branches (R15): confirm_name — taking the message without checking the name (かしこまりました, 山本に申し伝えます…) → confirm_side, where she checks it; to_tanaka — a bare お疲れ様でした／良いお年を／来年もよろしく → tanaka_otsukare (田中先輩 says お世話になりました first). Accepted on the main path by choice, with YAML comments: 少々お待ちください at greet_back, a bare 失礼いたします at say_bye, お疲れ様でした／お先に失礼します at to_buchou (each is polite and the next line fits).
- Pins: 良いお年を merged (2126050); お待ち／お伝え／お過ごし／お迎え get `base:` so the cards show 待つ／伝える／過ごす／迎える; 迎える s4 "to reach (a time)"; 少々 s2 "a moment"; 年明け 1469220 (not ねんあけ); 伝言 1582180; 改めて s1; 伺う s1; 挨拶 s1 "greeting"; 取引先, 念のため, こちらこそ merged. 短い間 read みじかいあいだ (not taught).
- validate warnings kept: 会議中 (merged reading, no JMdict headword, not taught), 12月28日／12時40分 in the memo (merged readings), せる (待たせる in hint text; read correctly).
- Teach words: 23 (21 on the main path; 念のため only at confirm_side, 一年間 only at tanaka_otsukare).
- Probes (/tmp/sidequest-day29-shigoto-osame, real JMdict, f-m and m-f, not committed): 241/241 as intended on both after one fix round (added はい、 openers at greet_back, 〜って言っていました at buchou_back, お疲れ様でした。今年も… and casual お疲れ様 at to_tanaka). Intended misses include はい, もしもし, ちょっと待ってください, bare お電話ありがとうございます, 小林様でよろしかったでしょうか, 了解です (to a client), 良いお年をお過ごしください, いいお年を, 小林さんでした (no から), お世話になったね／お疲れ様 to 部長, ご苦労様でした.

## Decisions

(controller's language review)

## Controller language review (Claude, 2026-12-23; no Gemini)

Read every line, option, accept grid and hint. Keigo is right throughout: でございます／さようでございますか, お～ください (お待ち・お伝え・お迎え・お過ごし), ご＋漢語 (ご挨拶・ご連絡・ご指導・ご協力), よろしいでしょうか; the uchi/soto slip (山本部長…いらっしゃいます → 山本は) is a good `_again`-style lesson. Accept grids cover the natural replies (probes 241/241).

**Decisions:**
- buchou_reply: 部長 now says he saw the memo before 「来年もよろしく、と言っていたんだね」, so the line also fits a player who only said it was a year-end call. Applied.
- nakamura: she spoke polite Japanese to the player on day 18; her line is now polite (毎日巻いています／寒くないんです, 皆さんにもらった). Applied.
- Accepted without branching: 少々お待ちください as the first reply, a bare 失礼いたします, お先に失礼します to 部長: all correct things to say there. Kept.
- New canon names 青葉システム (her company) and 大川商事 (client): kept.
