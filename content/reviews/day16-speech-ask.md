# AI cross-check: day16-speech-ask

prompt: content/REVIEWING.md · input: review/day16-speech-ask.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

## Gemini run 2026-12-19: not run

`npm run ai-review day16-speech-ask` was blocked by the monthly spending guard (~$1.95 of $2.00 used, next request estimated up to $0.06). No request was made; limits were not raised. Re-run in January, then set `review: ai-checked`.

## Decisions

Decided by the implementer (Claude).

### Author self-check, 2026-12-19 (Claude, Opus language review)
- 読み lines read; fixes before commit: 一人ずつ read いちにん → `readings:` 一人: ひとり; 何でも read なにでも → なんでも; 十分 pinned じゅうぶん (1分くらいで十分, not じっぷん) and 1分 いっぷん; 長さ merged (ながさ, the teach card was empty before); 2番 にばん; the potential 戻せ／直せ get `base:` 戻す／直す so the popup shows a real entry; 4,000円 and 19時 merged as in day5-bonenkai-signup; ホームの端 はし as in news-day16. The memo uses 1.–4. instead of circled numbers (kuromoji glued ①「 into one unknown token).
- Popup senses (export `(teach)` rows): 挨拶 "speech (congratulatory or appreciative); address" (1151120 s2, not "greeting"); 無事 "safely; without incident" (1530030 s2); 落ち着く "to settle down; to become stable" (1589220 s2, the office, not a person). The other 21 cards show the sense the scene means.
- Continuity with docs/canon.md and day5-bonenkai-signup: Fri 18 Dec, 居酒屋「まるや」 by the station, 19時, 会費 4,000円 collected on the day by the 幹事 田中先輩 (the day-5 sheet: 当日、幹事が集めます). 部長's reasons are this year's real events (day-8 release, 鈴木さん from day 9, yesterday's incident). Day 16's news (izakaya booked up this week; don't walk on the platform edge after drinking) is in details and tanaka_bye. The wrap points to Thursday night's practice (day18-toast-practice) and "three days until Friday" is right for Tuesday.
- Grammar: 普通形＋んですが is shown by 部長 (実は、お願いがあるんですが: a personal favour, so he is more polite than his usual 〜かな; the note says so) and produced by the player twice (初めてなんですが、どのくらい話せばいいですか; そうなんです。ちょっと相談があるんですが). Vようにしています is shown twice by 部長 (お願いするようにしている, 短くするようにしている) before ask_habit, where she says her own habit, and 田中先輩 adds the ない形 (名前を言わないようにしてる). g-noha-desu is reviewed in topic_release.
- Typed answers probed with the real JMdict (63 probes, /tmp, not committed): all as intended. After the first run I added the 〜んですけど openers, the 〜でしょうか questions, 何分ぐらいですか, アドバイスをもらえますか, そうなんですよ。ちょっと緊張しています (branch) and the plain ようにしている forms. Left out on purpose: questions about time or place in ask_length (the narration pins the question to the length, and 部長 sends her to the 幹事 for details); a bare いいえ in ask_tanaka (contradicts what 部長 just arranged). A bare はい in ask_tanaka is a real answer to her yes/no question and goes to the tanaka_sou branch; a bare はい in ask_length and ask_habit says nothing and is rejected.
- Etiquette: あ、いいですよ to a superior's request is hedged ("can sound as if you are giving permission"), names the social point (accepting a boss's request with はい、喜んで／私でよければ), and the option's en ("Oh, sure.") does not give it away; reply_again offers only the two good replies.
- Native-editor pass: removed the doubled ちょっと in buchou_ask (ちょっといいかな。……実は、お願いがあるんですが); tanaka_tips now says 私は…そこに気をつけてる (not 私も), so it fits any habit the player names. 部長 casual-polite and kind, 田中先輩 casual (〜ね, 〜よ, しといて, なっちゃう), the player です／ます.

### Opus language review (task-8-review.md), fix round 1, 2026-12-19
- Important 1, topic_release: 無事 is gone, because the day-8 release caused the deletion. The line is now 「昨日のことはあったけど、あのリリースはみんなで頑張ったもんね。『大きなリリースを乗り越えられたのは、皆さんのおかげです』なんて、どう？」 (the cleft is kept). 乗り越える is taught instead (pinned to 1354770 s2 "to overcome; to get through"), and the 無事 pin is removed.
- Important 2, accept lists:
  - ask_length is now a full grid: openers × length questions. The openers are 初めてな／挨拶は初めてな／するのは初めてな／したことがない／一度もしたことがない／実は、… in both 〜んですが and 〜んですけど, plus three ので openers, each also with a 部長、 vocative. The questions are どのくらい／どのぐらい／どれくらい／どれぐらい／何分くらい／何分ぐらい／何分 × 話せば／話したら いいですか／いいでしょうか, 話すといいですか, 話せばいいんですか, 話せばよろしいですか, plus the length and time nouns and 短くていいですか. The what branch adds どんなことを言ったらいいですか, the でしょうか forms and 何について話せば／話したら.
  - ask_tanaka: every core now has both 〜んですが and 〜んですけど forms. Added お願いがある, 田中さん／田中先輩に相談がある, 緊張している, 初めてな／乾杯の挨拶は初めてな, 聞いてもいいですか, 教えてもらえますか, アドバイスをいただけますか, and the prefixes はい、そうです。, そうなんです。実は、, はい。実は、.
  - ask_habit: added the reviewer's cores (落ち着いて, 深呼吸, 相手の目を見て, メモを見ながら, ゆっくりはっきり, 声を大きく, 緊張しない, 笑顔でいる, 下を向かない, 前もって練習, メモしておく, 心がけています, はっきり話すことです, …ことに気をつけています), the prefixes はい、あります。 and そうですね、, and the none-branch answers 特に何もないです, あまりないです, 人前で話すのは苦手です and 人前で話すのが苦手で、わかりません.
- Important 3 (controller ruling): a bare はい, そうです, そうなんです or そうなんですよ in ask_tanaka is now rejected, and the test checks this. 部長に頼まれました／お願いされました, (ちょっと／すごく／とても)緊張しています and 私がします／やります still branch to tanaka_sou. In ask_length, the bare question without an opener now goes to a new node, length_plain: 部長 asks 初めて？, her reply 「はい、初めてなんですが……」 models the opener, and the path continues to buchou_what and buchou_short. Every path now produces or shows 〜んですが.
- Minors:
  - The note on 部長's です／ます is hedged (頼みごとをする時は、上の人でも少していねいな言い方になることがあります).
  - buchou_short now says 乾杯の挨拶は、短くしてもらうようにしているんだ, and the canon reads "he likes the toast kept short".
  - g-you-ni-shite-iru gained a sentence contrasting it with 〜ことにしている; buchou_why keeps ようにしている.
  - The memo now opens with 「僭越ながら、乾杯の音頭を取らせていただきます。」 (merged reading せんえつながら, 音頭 おんど) and is renumbered 1.–5.; topic refers to 3番. Canon is updated to match.
  - g-ndesuga notes that 〜んですけど is just as common in polite speech.
  - tanaka_sou says 困ったことがあったら、相談してね, so 何でも is not repeated.
  - topic_incident uses かも only once (…言うなら、いいんじゃない？) and says その日のうちに戻せました.
  - 端 has an authored gloss, "edge (e.g. of a platform); end".
  - The grid oddities in item 12 are left in: they are harmless.
- Re-probed with the real JMdict. My set is 80 probes and all pass. In the reviewer's set (/tmp/sq-rev8, 114 probes), 108 pass. The other 6 now behave differently from what that set expected, as intended by the ruling: the two bare questions go to length_plain, and the four bare yes answers are rejected.
