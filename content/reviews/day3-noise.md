# AI cross-check: day3-noise

prompt: content/REVIEWING.md · input: review/day3-noise.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

No Gemini run has answered yet. One run on 2026-11-30: gemini-3.8-flash and gemini-3.5-flash answered 429 (quota or rate limit) twice each, and the spending guard then stopped gemini-3.7-flash before any request (`monthly spending limit would be exceeded (estimated $1.9431 used this month, this request could cost up to $0.0584, limit $2.00)`). The limit was not raised. The quest therefore stays `review: unreviewed`. Re-run `npm run ai-review day3-noise` once the quota or monthly budget allows.

## Decisions

Decided by the implementer (Claude), 2026-11-30.

There are no Gemini findings to decide yet. Only the author self-check below has been done.

### Author self-check, 2026-11-30 (Claude)
- Every 読み cell and every `(teach)` card in the export was read. Fixes:
  - 夜中 was read やちゅう ("during the night"). Fixed with `夜中: よなか` and a pin to JMdict 1536930.
  - 回す showed "to turn; to rotate". Pinned to sense 5 ("to turn on … a washing machine").
  - 越す showed "to cross over". Pinned to sense 5 ("to move house").
  - 助かる showed "to be saved, to be rescued". Pinned to sense 3 ("to be helped").
  - 階 pinned to かい (1203020); 響く pinned to ひびく (1238610), not どよめく.
  - こちらこそ was split; merged and pinned (1004510). おかけ in two accepted answers was pinned to 掛ける sense 8 ("to cause inconvenience") to clear its warning.
  - 意外と has no JMdict entry; it is not taught (the note explains it), and the warning is justified next to the node.
- Native-editor pass on every line: after_promise first opened with いえ、こちらこそ; since it answers a promise rather than an apology, it now opens with ありがとうございます。こちらこそ、…すみませんでした.

### Task review round 1, 2026-12-01 (controller's language check, applied by Claude)
- `promise` accept list rebuilt as every prefix × every core (871 answers; the sets are named in a YAML comment above the node). Adds 夜中 forms, 注意します, the positive 〜ようにします, そうします.
- sorry_ok: やっぱり洗濯機だった → やっぱりこちらだった (she had already named the machine).
- sato_line: back to 佐藤さん's polite です／ます register (いらしてた, 〜んですよね, 気にしないでくださいね).
- reply: option 0 gives the same reason as the slip in the right order; etiquette note says to keep the reason short and after the apology. Option 1 en, the choice note, sorry_ok hints.ja, after_promise wording (アパートですし、お互い様ですから) and the g-you-ni-suru note (a softer promise than 〜しません) were also revised.
