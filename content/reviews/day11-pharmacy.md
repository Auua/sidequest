# AI cross-check: day11-pharmacy

prompt: content/REVIEWING.md · input: review/day11-pharmacy.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

## Gemini run 2026-12-10 (gemini-3.5-flash)

Answered by gemini-3.5-flash after: gemini-3.8-flash (Gemini quota or rate limit reached (429). Wait, or check the limits in AI Studio.).

| # | node | problem | suggested fix |
| --- | --- | --- | --- |
| 1 | meal | The reading (読み) for 食後 (しょくご) has a typo: しろくご. | しょくごにのむおくすりですがおしょくじはとれていますか |

## Decisions

- 2026-12-10 #1 (meal: 食後 read しろくご): **not applied.** The export's reading column for meal is しょくごにのむおくすりですがおしょくじはとれていますか, and the teach card reads 食後 · しょくご; there is no typo to fix (a misread by the model).

### Edits after the Gemini run (author's own read, no new run)
- techou_new: 次から病院や薬局に来る時は → 次からは、病院や薬局に行く時、これを忘れないでくださいね (the clerk speaks from the pharmacy, so 来る did not fit 病院; ないでください kept).

### Edits after the language review (2026-12-10, no new Gemini run)
- Important 1: widened typed accepts, probed with the real dictionary (scratchpad probe15.mts over my cases and the reviewer's cases15r.json; only the intended rejects remain: bare はい／うん, 忘れました／初めてです at techou, カードで… at pay):
  - questions: 質問はありません／特に質問はありません; a statement × thanks grid (特にありません。／特にないです。／大丈夫です。… × ありがとうございます／ございました／わかりました); お酒・ビールは（飲んでも）大丈夫ですか／いいですか; 〜やめていいですか; すぐ効くんですか.
  - meal: 食べられないです forms, a 昨日から／朝から／今朝から lead grid, 喉が痛いので reasons; the meal_ok branch takes おかゆなら食べられます, ちょっとだけ食べました, なんとか, 少し, まあまあです.
  - techou: a statement × request grid (持っていません。／ありません。／持っていないので、… × 作ってもらえますか／作っていただけますか／作ってください／お願いします), まだありません, （お薬）手帳はありません.
  - drive: 車は持っていないです, 車がないです, 免許がないので（しません）, 運転できません.
  - allergy: ほかの薬は飲んでいません, 他に飲んでいる薬はありません, 飲んでいません, どっちも／両方ともありません, ないです。大丈夫です.
  - pay: a thanks × お世話になりました／失礼します grid; ありがとう.
  - mom_ask: うん、大丈夫。 lead; 言われたとおり飲む, 〜から大丈夫(だよ).
- Minor 2: 抑える pinned to { id: 2836285, sense: 2 } ("to check; to curb; to suppress"); the wrong header comment removed (the warning came from the gloss pin).
- Minor 3: explain_again → 大事なことなので、少しだけご説明させてくださいね。 Minor 4: told → 〜休んだ、と送ると. Minor 5: outside hint スマホが鳴りました. Minor 6: mom_end ゆっくり休みなさいね. Minor 7: お車の運転はされますか. Minor 8: 行かれる時. Minor 9: etiquette note hedged (特に初めてのお薬の時). Minor 10: pay hint ８４０円を払って、薬と手帳を受け取りました (no card branch: node cap). Minor 12: added q_missed (飲み忘れたら… → 気づいた時に飲んで…２回分を一度に飲まないでください), node 30 of 30.
