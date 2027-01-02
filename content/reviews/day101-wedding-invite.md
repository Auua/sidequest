# Review: day101-wedding-invite

prompt: content/REVIEWING.md · input: review/day101-wedding-invite.md

No Gemini in Build 15: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles, home 朝 (ruling 4; D T). 美咲ちゃん's invitation (document, formal style without punctuation), 母's LINE (typed deadline with って書いてある; a plain 三月二十日まで branches to 母's echo), とのことです twice (relayed message; the LINE variant without です), the reply card (document), typed question 「御芳名」ってどういう意味？ → 母 explains with という意味, the 御／御芳／行→様 rules, the 出席 choice (slip: blacking out 御欠席 → `_again` with the two double-line options), the message (two fine options), typed: posting it today after work, 美咲ちゃん on LINE (variants ちゃん／くん), the invoice deadline at the close. 24 nodes, 24 teach words.
- Grammar: new g-to-no-koto (vault "普通形とのことだ (kuulemma, viesti)", the id from the coverage map; checked against vault-suggest's title row) on mama_deadline and mama_misaki. Review g-to-kaite-aru on mama_plain and mama_fuyou (という意味).
- Sources: all authored; the note's examples are Tatoeba 95547, 192626, 11286195 (unchanged). The invitation follows the usual 招待状 template (謹啓…謹白, 記 left out to keep it short).
- Typed nodes, probed with the real JMdict (script /tmp/sidequest-day101/, not committed): 86/86 as intended. deadline_q 35 (って／と書いてある／あります／あった, 書いてる, 二十日, digits, kana, 届いたよ openers; plain answers → mama_plain; misses: はい, 四月十日, 三月十日まで, 二十日 alone (could be a date guess; kept out), 届いた). fuyou_q 24 (どういう意味／何／何て意味／意味を教えて, ご芳名 in kana+kanji, kana; misses: 芳名, 名前, 御住所…, 御芳名 alone). 御芳名ってなん is accepted (engine rule at the end of a sentence; harmless). post_q 28 (today × 出す／送る／ポストに入れる／出してくる／出しとく／つもり; misses: 明日, 二十日, 来週, 書けた, 今日).
- Choices for the reviewer: 母 using とのことです in a casual LINE (ruling 4 asks for it; the note says family use it when relaying a message properly); 書いてる accepted for 書いてある (colloquial).
- New canon: 父 put the parents' invitation away; 母 and 父 attend; 拓也さん works in 名古屋, kind; おばあちゃん finds phone photos hard to see (so the printed photos).
- Pins: いとこ (gloss "cousin"; JMdict splits by gender), 行 (gloss, noun only, reading いき), 二重線 (gloss), 囲む 1155980/1, 表 1489340/2 (reading おもて). 何 read なん (何て書こう).

## Claude review (2026-12-24)

Read in full; no changes. Set `review: ai-checked`.
