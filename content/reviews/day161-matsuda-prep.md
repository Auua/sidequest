# Review: day161-matsuda-prep

prompt: content/REVIEWING.md · input: review/day161-matsuda-prep.md

No Gemini in Build 23: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles, home 夜 (ruling 8; D T). The spec notes, the agenda (written style) and a question for 井上さん, the night before Mon 10 May (二時, 大川商事's showroom, 井上さん sitting in, with 藤井さん: matches agent E's day 158/159 canon, as the controller relayed). 20 nodes, 19 teach words. No variants.
- Targets (every profile, no variants):
  - g-to-no-koto: memo (松田様のメールによると、井上様と相談して決めたとのこと), q_note (電話で申し込んだお客様は、今までどおり、井上様がノートに書くとのこと). Written-note use, which the note names (メモ・仕事の連絡).
  - g-to-iu-to: f_line (明日と言うと、私の初めてのショールームから、ちょうど二週間ですね: moving on), f_other (議題の「その他」と言うと、ボタンのことですか？: checking).
  - g-to-iu-no-wa: f_doseki (「同席」というのは、一緒にその場に出ることですよね: a word from 松田さん's mail that 藤井さん looked up).
- Etiquette: att option 3 (松田さん、井上さん、藤井さん in a client-facing agenda) → att_slip → att_again (two 様 versions). Distinct from day 142's お疲れ様です slip.
- Typed: time_q (十四時 / 二時 / 午後二時 with から／です／より, 五月十日の／月曜日の; 十時, 三時, 十日, 二時半, 十四日 rejected; 14:00 with a colon is not matched — left out, a YAML-only format); f_q (三十分 with 当日は／当日のキャンセルは, です／だった／になった／に決まった／待つ, 二時間じゃなくて, 半時間, かな; 二時間, 一時間, 十分, 二十分 rejected; vague 三十分くらい left out). Probe with the real JMdict: 80 answers (40 per node, 29 wrong or left out), 0 unexpected misses after adding 〜に決まりました, かな, だったと思う.
- New canon chosen: the question for 井上さん (one order for notebook and mail customers), 一時十五分 departure from the office, the printed agenda.
- Pins: 枠 1562610/5 (time slot), 仕様 1305500/2 (specification), 扱い 1153430/1, 空き 1609010/2.
- validate warnings kept: 二時間 (merged duration).
- Sources: all authored.

## Claude review (2026-12-25)

- `f_line`: 27 Apr → 10 May is 13 days, so 「ちょうど二週間」 → 「もうすぐ二週間」 (hint and English too).
Set `review: ai-checked`.
