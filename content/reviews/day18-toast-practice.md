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
