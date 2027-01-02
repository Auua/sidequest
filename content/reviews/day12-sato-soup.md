# AI cross-check: day12-sato-soup

prompt: content/REVIEWING.md · input: review/day12-sato-soup.md · one section per Gemini run (newest last)

Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).

## Gemini run 2026-12-10 (gemini-3.5-flash)

Answered by gemini-3.5-flash after: gemini-3.8-flash (Gemini quota or rate limit reached (429). Wait, or check the limits in AI Studio.).

| # | node | problem | suggested fix |
| --- | --- | --- | --- |
| 1 | mom_ask | The reading (読み) for 「一人だと」 is given as いちにんだと, but 「一人」 meaning 'on one's own / alone' must be read ひとり. | ごはんちゃんとたべてるひとりだとつくるのもたいへんでしょう |

## Decisions

- 2026-12-10 #1 (mom_ask 一人だと read いちにん): applied. Added `一人: ひとり` to `readings:`; the export now reads ひとりだと. Every other line's reading was rechecked in the export (３７．４度, ４分 よんぶ, お隣さん おとなりさん, 山口 やまぐち, お互い様, LINE らいん): all correct.
- Author's own pass while deciding (not a Gemini finding): dropped the fever prefix はい、少し。 (it produced はい、少し。少し下がりました); はい、少し／ええ、少し stay as plain answers.
- Post-review edits (Opus language review, fix round 1; no new Gemini run):
  - the visit's sato +1 moved from the receive choice to sato_bye, after the お互い様 gate (a sato-2 player no longer hears 前にも言ったでしょう)
  - mom_what now asks only 自分で作ったの？ (the スープ answers had already named the food)
  - offer, fever, sato_bye, mom_ask and mom_what accepts rebuilt as grids and widened (お言葉に甘えて, 〜てきてほしいです, あの／もしよければ, the three-item list, お気遣い…, 昨日薬局で買ったので…, が-forms in fever, container-return add-ons, くれたから大丈夫, particle-less 持ってきて／作って); bare はい、少し／ええ、少し now rejected
  - sato_hi 休んでるところ; receive hint no longer steers past the slip; mom_echo says お隣さん, and its note on が／に is clarified; ginger note; g-kureru en scoped to standard speech.
- Fix round 2 (re-review): mom_ask lead-ins 食べたよ／うん、大丈夫／大丈夫だよ／今日は restored for 隣の佐藤さん and 佐藤さん; stray 食べたよ、お隣さん prefix removed.

**Final review fixes (2026-12-12):** senses pin ひく: { id: 1169250, sense: 6 } ("to catch (a cold)"), so 風邪をひく no longer shows 引く "to pull".
