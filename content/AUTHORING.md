# Authoring quests

Rules every quest follows (Tasks 13–17 and later). The schema is `src/content/schema.ts`; `npm run validate` checks most of what follows.

## Shape
- A quest has **12–30 nodes**, at least **one choice option with an `etiquette` consequence**, and at least **5 teach words**.
- Every `line`, `choice` and `input` node carries the full **hint ladder**: `hints.ja` (the same idea in simpler Japanese), `hints.note` (a reading or grammar note, in Japanese), `hints.en` (English).
- **A teach word must occur in the node's own `text`.** The review card's sentence is that text, and the card's reading and meaning are looked up in it. A word that is only in the options, the accepted answers or the hints gives an empty card, so the validator rejects it (ruling R22). To teach a word that only the player says (an option or a typed answer), put the teach on a nearby line whose text contains it, for example the NPC's reply, or the next line that mentions it. Do not teach it on the choice or input itself. `teach` on a **choice** node therefore also needs `text`. Trade-off: words that only the player says (options, typed answers) are not taught where the player says them. That waits for per-answer teach events (stage 2).
- **Typed answers (`input`):** `accept` lists the answers that go to `next`. Kana forms match through each answer's reading, so list kanji forms. Accepted answers need not list other spellings of the same words either: each word may be typed as written, in kana, or in another standard JMdict kanji form of the same entry (わかりました also takes 分かりました; ください／くださる take 下さい, いただく／いただける take 頂く, いたす takes 致す, even as helper verbs after て); 何 takes the other of なに／なん unless a known-wrong context follows (both are accepted before split copula/particle tokens: なんだろう, なんでしたか, なんていう, なんじゃない, なんぐらい, なにで; なに only before を／が／も／に／か／へ or at the end, never なん before を／が／に／へ, and neither reading is added before a counter: 何日 is not なににち), 暖かい／温かい take あったかい, mixed freely word by word. A short list of JMdict forms that would mean another word is not credited (`WRONG_WORD_KANJI` in `src/lang/dict.ts`: うまい not 甘い, におい not 臭い, さき not 前, ほか not 外); other real spellings (身体, 税込, 着払) still match. An accept written with kanji numerals (二十枚, 四十五リットル) also takes the digits (20枚, ２０枚) and kana (にじゅうまい), but only for real numbers (number tokens, or a number fused with its counter): 十分 じゅうぶん, 精一杯 and 二日酔い get no digits, and 一日 read いちにち takes 1日 but not ついたち (pin `readings:` 一日: ついたち for the date); a `readings:`-merged date (一月一日: いちがつついたち) takes 1月1日. Digits in an accept already took the kana, but kanji numerals typed against a digit accept are not covered. A kana word with common homophones (すき, はし) only gets its kanji spellings when a `senses:` pin names its entry (everyday verbs such as みる, くる, かう are covered by a built-in list). Write nouns in kanji even in otherwise kana answers (水をください, not みずをください): kuromoji splits kana nouns badly, so their kanji spelling may not be credited. Punctuation and spaces are ignored. Be generous: cover the short natural replies a native speaker would give.
- **No filler openers in `accept`.** A typed answer may start with one to three fillers (あ、 えっと、 あの、 じゃあ、 では、 すみません、) and still match, so do not multiply accept lists by them. Keep openers that carry meaning (おかげさまで、 実は、 etc.).
- **When a question has two natural answers, accept both and branch.** A typed reply that is correct Japanese must never be marked wrong just because the story wanted the other answer. Put the other direction in `branches`:
  ```yaml
  accept: [大丈夫です, 結構です]          # → next
  next: total
  branches:
    - { accept: [お願いします, はい], next: warm_yes }   # its own short scene, then rejoin
  ```
  `submit` checks `accept` first, then each branch in order, and the first match wins. Misses, hints and the reveal (which shows `accept[0]`) work as before. Branch answers are listed in the review export as `(accept, branch n)` rows. Like `accept`, they do not count for teach words (R22). Use the hints to steer toward the intended answer, but accept both.
- **Accept grids (`prefix` × `core`).** When an answer list is every prefix in front of every core, write the two sets and let the compiler expand them. A grid is an entry of `accept` (also in `branches` and `variants`) next to plain strings:
  ```yaml
  accept:
    - 控えます                                  # a plain answer
    - prefix: ['', はい、, すみません、]         # '' = no prefix
      core: [気をつけます, 今後は気をつけます]    # 3 × 2 = 6 answers
  ```
  Every `prefix[i] + core[j]` is accepted, duplicates are dropped, and the compiled answers are the same as if you had listed them all. Both lists must be non-empty, and `{player}` is banned in both. The review export and the Gemini prompt show a grid as `prefix {…} × core {…} (N answers)` with the readings of its diagonal only (`prefix[0] + core[j]` and `prefix[i] + core[0]`), so put the first prefix and first core you most want checked first, and keep each prefix and core a natural phrase on its own. Do not use a grid for combinations that are not all natural; list those as plain answers.
- **Variants checklist for typed answers.** Typed answers have missed natural variants in three quests so far. Before you finish an `accept` or `branches` list, go through each item:
  - with and without はい／いいえ (or いえ) in front;
  - です／ます forms, plus a plain short form where it fits (ステージング / ステージングです);
  - the reply families with their humble forms: 承知しました／承知いたしました, 了解しました／了解いたしました／了解です, わかりました, かしこまりました. Decide which list each family belongs in, so that a register the story wants to comment on becomes a branch rather than a miss;
  - the reply with a short reason or a "thanks" clause added (〜、ありがとうございます / 〜ので大丈夫です / 〜、見直しておきます);
  - casual and polite forms where the situation allows (行きます／行きましょう, いいですね／いいですよ, ご一緒します／ご一緒させてください);
  - the common polite declines: 遠慮しておきます, また今度（で／お願いします）, 今日はちょっと, with and without すみません／ごめんなさい;
  - ambiguous replies (大丈夫です after an invitation, いいです) go in neither list, with a YAML comment saying why.
- Each slot's quest ends with a reachable `end`. Wrong-choice loops (back to the same choice after etiquette feedback) are fine.
- **Day 1** needs at least one `branch` that reads a flag set in an earlier quest (for example, the partner's LINE message reacts to something from the konbini or office). Set flags with descriptive names (`took_out_rubbish`, `bought_pudding`) and list the ones later quests may read in the quest's header comment.

## Where the Japanese comes from
1. First search `data/raw/jpn_sentences.tsv` (`grep`) for sentences that fit the situation and use them **verbatim** with `source: tatoeba:<id>`. The validator rejects any difference.
2. Otherwise write the line fresh (`source: authored`), checking usage by hand in Weblio, JMdict examples and natural dialogue in web novels as **style reference only**. Never copy web-novel text, and never scrape Weblio.
3. Real, natural Japanese with kanji: furigana is automatic, so do not add readings in parentheses (they break tokenization) and do not simplify kanji away.

## Register per speaker
- Shop staff: 接客敬語 (いらっしゃいませ, 〜でよろしいでしょうか).
- 山本部長 and 田中先輩 at work: the right keigo (to 部長: 尊敬語／謙譲語; 先輩 may answer in softer です／ます).
- Neighbours (佐藤さん): polite です／ます, warm, may mix in friendly endings (〜ね, ありがとうね).
- The partner: casual speech.

## Characters and profiles
- Characters live in `content/characters.yaml`: `sato` (佐藤さん), `tanaka` (田中先輩), `yamamoto` (山本部長), and `partner` = **ハルト** (male) / **ユイ** (female). Walk-on roles use literal labels (店員). Narration and the player's own thoughts have no `speaker`.
- NPCs address the player as `{player}さん`. `{player}` is never allowed in `accept`, and `hints.en` is plain text (no `{player}`).
- Use `variants` (`when: { player?, partner? }`) wherever gender really changes the Japanese: casual first person, ちゃん／くん, the partner's speech. Do not copy whole files per profile. Gender-neutral quests leave `profiles` at the default.

## Readings and the dictionary
- If kuromoji splits a word or set phrase you teach (おはようございます, 行ってきます, ゴミ出し) or misreads one, add it to `readings:` (surface → hiragana). A multi-token key merges those tokens into one word.
  A value can also be `{ reading: とおっ, base: 通る, baseReading: とおる }` (`baseReading` optional, and only needed when the entry has several readings, e.g. 空く あく／すく). `base` sets the dictionary word the token means, so the popup, the review card and the vault match use it. Use it when the key is an inflected form (通っ, 開い, 行っ): without `base` the validator warns that the card would show the tokenizer's base word, which can be wrong (行っ read as 行う, 通っ as 通う). Overrides and `senses:` pins apply per surface to the whole quest. When one surface is several words (連れ the noun in お連れ様, 連れ the verb in 連れていく), add `pos: noun | verb | adjective` to the override (`{ reading: つれ, pos: noun, base: 連れ }`) or the pin (`{ id: 1559260, pos: noun }`, `{ gloss: …, pos: … }`): it then only applies to tokens kuromoji tags as that part of speech (a merged multi-token key is judged by its first token). `readings:` works the same in news items.
- **Check the card of every teach word** in the `(teach)` rows of `npm run export-review <id>`: each shows `label · reading · gloss`, which is what the review card and the word popup show. The dictionary lookup can pick the wrong homophone (かご → 加護 "divine protection") or the wrong first sense (お返し → "return gift" at a cash register). Pin the sense the scene means under `senses:` (surface or base → JMdict id, with `sense` counted from 1):
  ```yaml
  senses:
    お返し: { id: 1002640, sense: 3 }   # 〜円のお返しです: "change (in a cash transaction)"
    かご: 1590200                       # the entry only (籠); first sense
    ほくほく: { gloss: "soft and flaky (potatoes, squash)" }   # authored gloss when JMdict lacks the word
  ```
  A pin applies to every token of the quest with that surface or base, also tokens kuromoji tags as particles (ずつ). The card reading follows the entry's kana for the text's reading, or the quest's `readings:` override. The validator rejects a teach word without a dictionary entry or gloss, an unknown id, or a sense number out of range, and warns about a pin that matches no word.
- Fix every validator warning, or justify it in a YAML comment next to the node.

## Away scenes and backdrops

`content/places.yaml` lists the places outside town: `places: { aquarium: { name: 水族館 } }` (ids `a-z0-9-`). After adding one, run `npm run gen-backdrops` and commit `public/backdrops/<id>.svg`.
- A day slot with `away: <place id>` (and `location: station`) is started from the station door; the HUD shows the place and its backdrop appears behind the dialogue.
- `spawn: station` on a town slot places the player at the station's door when that slot becomes next (use it for the first town slot after an away or no-walk stretch).
- **No-walk slots** (a week away from the town): `location: away` with `away: <place id>` on a quest slot has no door. The place's backdrop and HUD place are up as soon as the slot is next, and the HUD's 続ける button starts it (news and menu stay usable; the town ignores the keys meanwhile). A review slot may use `location: away` too and omit `away`: it shows the previous away slot's backdrop. A town slot after it (day 35 `day35-back`, `location: home`) hides the backdrop again.
- **Slot condition:** a quest slot may carry `if: { flag: return_day, notEquals: 28 }` (or `equals:`, exactly one). A slot whose condition fails is skipped like a slot for another profile; an unset flag fails `equals` and passes `notEquals`. Read it with the same semantics as a `branch` node.
- **Engine items (Build 5):** a negative とく is expanded (write しておかない／しておかなければ; しとかない／しとかなきゃ match); おせち is one noun (kuromoji splits it into おせ＋ち); a `readings:`-merged clock time or duration in kanji (二時十分 にじじゅっぷん, 四時間 よじかん) takes digits (2時10分, 4時間) like a merged date.
- A line node with `backdrop: <place id>` switches the backdrop from that node on (e.g. moving from the aquarium to the zoo inside one quest).
- The validator errors on an unknown place in either field.

## Linking grammar notes to the vault

A `content/grammar/g-*.yaml` note may carry `vault: "<id>"`, the id of the matching grammar note in the learning vault (the note's file name without `.md`). The id is internal and never shown. With `VAULT_DIR` set, `npm run validate` errors on an id that is not in the vault; without it the field is ignored. Link only clear matches; leave a note unlinked when no vault note fits.

## Workflow (per quest)
1. Write the YAML (and any `content/grammar/g-*.yaml` it references) and add its slot to `content/days/dayN.yaml`.
2. `npm run validate` → 0 errors; fix or justify warnings.
3. `npm run export-review <id>` → `review/<id>.md`, then `npm run ai-review <id>` (Gemini cross-check, prompt in `content/REVIEWING.md`) → `content/reviews/<id>.md`.
4. Decide every finding: apply it, or record why not under **Decisions** in `content/reviews/<id>.md`. Re-validate, then set `review: ai-checked`. Gemini's suggestions are never applied automatically.
5. Play it (`npm run dev`) and commit.

## Lessons from Stage 2
Found in the Stage 2 reviews; these add to the rules above.
- Every combination a menu or document shows (dish × size × topping/side) must be orderable.
- Decision forms (〜にします／〜でいいです／〜にしようかな) and present-tense ありがとうございます count as answers.
- Never reject a realistic answer the scene doesn't pin down; branch other plausible numbers to a short reply instead.
- A bare はい that skips the drilled phrase is rejected (and tested as rejected).
- A choice option's `en` must not give away the etiquette slip.
- Hint paraphrases stay in the scene's register (お疲れ様でした is not ありがとう).
- Etiquette notes describe today's usage, hedged, not an over-strict rule.
- Check schedule maths against the in-game date (an estimate and the deadline must agree).
- Trace every branch for continuity: a later question must not offer what an earlier line on that path rules out.
- After one decline, a loop offers only the remaining options.
- Use accept grids for prefix × core instead of hand-expanding.

## News items

`content/news/dayN.yaml`: `day`, `headline`, `text` (3 to 6 sentences, split after 。！？), `en`, `source: authored`, `review`, and optional `readings:` / `senses:` like a quest. `{player}` is not allowed. It needs a matching `content/days/dayN.yaml`. News teaches nothing by itself (no `teach`). Review it with `npm run export-review news-dayN`.

Numbers with irregular readings (4時 よじ, 9時 くじ, 1日 ついたち, 2–10日, 14日, 20日 はつか, 24日, 1個 いっこ, 6個 ろっこ, 8個 はっこ, 10個 じゅっこ) are written in kanji/kana or get a `readings:` pin.

## Lessons from Build 2

- **Slips:** after a slip pick, go to an `_again` node offering only the remaining options; never loop back to the same choice.
- **Typed accepts:** write accepts in the full form (取っておく, 買っていない) — the engine expands contracted input (取っとく, 買ってない) to match, not the other way round. Cover spoken forms without particles, present and past (〜って書いてあります／ありました), ちゃだめ／ほうがいい alternatives, decision forms (〜ておこうかな, 〜なきゃ, 〜ないと, 〜なくちゃ, にします, がいいです), and item lists as order-free grids (singles, pairs both orders, a three-item list). Don't list filler openers or other spellings of the same word; the engine handles them. Probe 10+ natural answers per input with the real dictionary (`loadDictIndex()`) before committing; the test fixture dictionary under-reports.
- **Final particles and contractions:** accept lists need no final ね／よ／よね (nor はーい for はい) and no なきゃ／なくちゃ variants (write なければ／なくては／なければいけない／なければならない; a final なきゃ／なくちゃ also matches those with いけない／ならない unsaid) and no てる／とく（ときます／ときました／とこう too）／ちゃう variants (てます, てた, じゃう too); the engine strips one final ね／よ／よね (and the だ before it: 大丈夫だよ matches 大丈夫) and expands spoken contractions at match time.
- **Grids** generate every combination: check they read naturally (no おかげさまで + bad news, no doubled sentences, no 〜よので), and keep one node under ~8k answers.
- **Show before you expect:** the scene must show what a hint or an expected answer assumes.
- **Notes:** grammar rules state their scope (not "never say X"); etiquette notes name the real social point (cause and apology, waiting your turn), not a grammar form as the fault.
- **Flags and scores:** if a choice's `effects` change a score that a later node gates on, check the order with a playthrough from the start.
- **Profiles:** partner lines (ハルト／ユイ) only in `profiles: [f-m]` quests or behind f-m-only flags; English hints must not assume the player's gender.
- **Don't end every quest the same way** (e.g. 母's LINE): vary closings across a day.
- **Pins:** kana ひく (catch a cold) → `{ id: 1169250, sense: 6 }`; pin any word whose popup would show the wrong sense (check `export-review`).
