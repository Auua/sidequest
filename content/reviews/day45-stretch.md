# Review: day45-stretch

prompt: content/REVIEWING.md · input: review/day45-stretch.md

No Gemini in Build 7 (Anna): the controller does the language review and records it with its decisions below.

## Author notes

Written by the implementer (Claude, agent D), 2026-12-23. All lines `source: authored` (the video's instructions are written in the gentle 〜ましょう／〜てくださいね of exercise videos; no web text copied).

- Scene: Wed 13 Jan, home 夜, all profiles (D C). Follows day45-back-pain's advice (stretch before bed, stand up once an hour). The search results are a document; the instructor speaks as a literal label 動画の先生 (no new character).
- Grammar: review g-nagara (vault "V(-ます)ながら (samalla kun)", the outline's review point): v_breath 吐きながら, follow_wrong, feel (見ながら／聞きながら), v_chair 仕事をしながら. Also g-yasui-nikui (bed 寝やすい) from day45-back-pain. No new note.
- Etiquette slip (pick): the 30-minute jumping video at ten at night in a flat (noise and vibration to the flat below; hedged; also a hard workout with a sore back). pick_again offers only the two good videos.
- Flags: sets `stretch_video` = desk | short (read only by video_branch; unset → short_end). Reads none.
- Comprehension choice (follow): holding the breath and pulling hard → follow_wrong corrects it with the instructor's words, then rejoins.
- Typed (note_q): a sticky-note memo, so dictionary-form answers (一時間に一回立つ／立って歩くこと, 一時間ごとに／おきに). The other advice (寝る前にストレッチ, a chair or cushion, 無理をしない) is correct too and branches to note_home (R15), which adds the office line and rejoins.
- Pins: 吐く 2646460 s2 (the first pick was "to vomit"), 反対 s2 (opposite), 倒す authored gloss (tilt / lower to one side; JMdict s1 "throw down" too strong), 再生 1292960 s4 (playback), 丸める s1, ストレッチ s2, 腰, 湿布 as in day45-back-pain. Readings fixed from the export: 一回 いっかい (was いちかい), 方 かた (デスクワークの方へ; was ほう).
- Probes (real JMdict, /tmp/sidequest-day45-stretch, not committed): 42 probes on note_q (incl. digits, kana, wrong numbers); 42/42 as intended; 無理をしない then added to the branch.
- validate warnings kept: じわっ (onomatopoeia, no entry), 貼れる (potential, in a hint).
- Length: 21 nodes; 22 teach words.

## Decisions

(controller's language review)

## Claude review (2026-12-23)

Read in full; no changes. Set `review: ai-checked`.
