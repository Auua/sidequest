# AI cross-check: day18-toast-practice

prompt: content/REVIEWING.md · input: review/day18-toast-practice.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

## Gemini run 2026-12-19: not run

`npm run ai-review day18-toast-practice` was blocked by the monthly spending guard (~$1.95 of $2.00 used, next request estimated up to $0.064). No request was made; limits were not raised. Re-run in January, then set `review: ai-checked`.

## Decisions

Decided by the implementer (Claude).

### Author self-check, 2026-12-19 (Claude, Opus)
- 読み lines read in the export: 僭越ながら (one expression), 音頭, 取らせ (base 取る), 一年 いちねん, 一言 ひとこと, 十分 じゅうぶん, 一分 いっぷん, 水道管, 下書き, 例文, 本番, 噛ん (base 噛む), 教わっ (base 教わる), 書け／直せ／戻せ (potential, base 書く／直す／戻す) pinned. 一年目 and 四十秒 read correctly unmerged (いちねんめ, よんじゅうびょう); merging them only produced "not in dictionary" warnings, so they are not merged. 声に出す has no JMdict entry, so it is not taught.
- Popup senses (export `(teach)` rows): いよいよ "at last; finally" (1587670 s2), 足す "to add (something)" (1404700 s2), 噛む "to fumble one's words" (1209240 s3), 障害 authored gloss as in day15, 挨拶 "speech" (1151120 s2), 乗り越える "to get through" (1354770 s2). The other cards show the sense the scene means.
- Continuity with docs/canon.md, day16-speech-ask and news day18: Thu 17 Dec, night; the memo was stuck by her office computer on day 16, so she brings it home; she planned to practise Thursday night. Parts 1, 2, 4, 5 are the memo's wording (4 is written いたします in her draft). 部長: "about a minute is plenty" (day 16): forty seconds, then about a minute with one extra line. The release was day 8 (先週 on 17 and 18 Dec), the incident Monday 14 Dec, all back the same day; 鈴木さん is a first-year who joined on day 9. 鈴木さん's mistake was Wednesday (day 17); the toast is Friday, so it says 水曜日, not 昨日. News: another 寒波 and frozen pipes; she has wrapped the pipe.
- Grammar: S1が、S2 in the example toasts, ga_explain, each part-3 input (both halves shown, joined with が) and each draft. New note g-ga-s2 (vault "S1が、S2 (mutta)", checked by validate with VAULT_DIR set); Tatoeba examples 4250969, 171581, 147529; the note sets it apart from g-ndesuga. 普通形と思います as review in next_year (the plain thought is shown, she adds と思います) and omou_note. g-noha-desu appears in one option (not taught there); g-you-ni-suru in close.
- Branches (R15): the same part-3 sentence with けど／けれど(も), split with でも／しかし／けれども, or with a plain-form first half is correct Japanese and branches to ga_note (a formal toast often sounds more proper with が; hedged), then rejoins. A bare statement for next_year (〜になります／〜になるでしょう／〜にしましょう) branches to omou_note, then rejoins. Misses (tested): bare はい, either half alone, 〜いい一年だと思います, the plain thought without と思います.
- Typed answers probed with the real JMdict (52 probes, /tmp, not committed): all as intended after two fixes: その日の内に (kanji) was missed, so the incident accepts are written with 内 (kana うち still matches through the reading); 良い was not matched from いい, so 良い forms are listed for next_year. 乗りこえる (mixed okurigana, not a JMdict form) is a miss; left as is.
- Etiquette: the slip (telling 鈴木さん's Wednesday mistake in the toast) names the social point (it can embarrass a junior in front of everyone, even meant as a funny story), is hedged (ことがあります, 多いようです), and its en is a plain translation. add_again offers only the two good lines.
- Length: 26 nodes (≤30); 21 teach words in the quest, 17–19 on any one path (仲間／障害／乗り越える one per topic; きちんと and 言い切る only on the branches).

### Opus language review, 2026-12-22 (task-13-review.md): decisions
- Important #1 (the slip repeats day 17 and breaks continuity on suzuki): applied. The 鈴木さん slip is gone on every path, and the ページを全部消して wording with it. The new slip is 月曜日の障害は、私のリリースが原因でした。本当に申し訳ありませんでした。 Its note: a toast is there to start the party in a good mood, most people keep apologies and 反省 for work (hedged), and 部長 said it was no one's fault (day15 buchou_noblame). add_again: ……やっぱり、乾杯の前に謝るのはやめておこう。部長も、誰のせいでもないと言っていた。
- Important #2 (ga_note): applied. The new text covers plain-form + が, けど and the でも split: です・ます形に「が」をつけて一つの文にすると、きちんとした感じに聞こえることが多い. The ga_explain note and g-ga-s2 are scoped: before が a plain form is fine, but in a です／ます speech people usually keep です／ます.
- Important #3 (omou_note): applied as option (b): それも、間違いじゃない。でも、ここは自分の気持ちを言うところだから、「と思います」をつけて、言い切らないで、やわらかくしよう。 〜になりますように／〜になるといいですね／〜になったらいいですね／〜にしていきましょう now branch to it.
- Important #4 (grids): applied. Each part-3 grid is now a first half × joiner prefix with one shared core list, generated. Main accept: polite + が／。ですが、. Branch to ga_note: polite + けど／けれど／けれども／けども／。でも、／。しかし、／。けれども、／。けど、, plain + が／けど／けれど／けれども／けども／。でも、／。しかし、, and any joiner with a plain second half.
  - Added: 月曜の, なんとか, もうすっかり, a bare もう-less second half, 私たちのチームの／チームにとって／立派なチームの仲間, 大事な仲間になりました.
  - Incident accepts (皆さん／みんな／皆様) × (その日の内に／すぐに／–) × six verbs, plus データを戻せました.
  - next_year is a grid over 来年は／も／(きっと) × もっと／もっともっと／さらに／今年よりもっと／– × いい／良い 一年／年 × と思います／と思っております／と思っています／にできると思います／と信じています.
  - Node sizes: release 5280, suzuki 4704, incident 7350, next_year 3904 (each under ~8k).
  - Intended misses: ら抜き 乗り越えれました, 無事に乗り越えられました (day 16 avoids 無事 because the release caused the incident), 乗りこえ (mixed okurigana), 〜いい一年だと思います, plain 〜になると思う.
- Minor #1 (mechanical drill): applied. The narration shows the two ideas as plain-form notes (「リリース → 大変だった」「皆さんのおかげ → 乗り越えられた」), and she says them in です・ます form with が. hints.ja keeps the full sentence.
- Minor #2 (place of the extra line): applied. add asks for a line 来年の話の前に. Canon records the order: topic sentence → toast_extra line → 来年は、もっといい一年になると思います → part 4.
- Minor #3 (来年 twice): kept. Part 4 stays 来年もよろしくお願いいたします, as the controller ruled; the repetition is normal in speech.
- Minor #4: moot (the slip was replaced).
- Minor #5 (close): applied. 田中先輩も言っていたとおり、早口にならないように、ゆっくり話すようにしよう; 教わる is no longer taught.
- Minor #6 (canon part 4): applied (お願いいたします recorded).
- Minor #7: applied (冷たい風がびゅうびゅう吹いている).
- Probes: reviewer set 82/85, own set 73/73. The 3 reviewer misses are the intended misses above.
