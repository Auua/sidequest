# Review: day106-tanaka-line

prompt: content/REVIEWING.md · input: review/day106-tanaka-line.md

No Gemini in Build 16: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles, home 夜, phone (ruling 2; P). Mon 15 Mar. 25 nodes (incl. end), 20 teach words.
- Ruling 1: 田中先輩 is on 有給 until 1 April and unpacking; no line puts her at work.
- Sources: all quest lines authored (LINE chat). g-no-question's examples: two verbatim Tatoeba (4824, 1317121), one authored from the quest.
- Grammar: g-no-question (new, vault "普通形の？ (puhekielinen selittava kysymys)"): t_rest (もう聞いたの？), kind_first (知ってるの, explanatory), t_plans (何か予定あるの？); know_q drills the polite counterpart (知ってるんですか) as ruling 2 allows. Review g-sou-desu-denbun: t_heard (大阪支社の人の話では、とても頼りになる人だそうよ) — she knows him herself (t_know is first-hand), the hearsay is what the 大阪 people say.
- Etiquette: 「田中さんがいなくても、もう大丈夫ですね」 → t_slip (それはちょっと寂しいな（笑）) → react_again.
- Typed: heard_q (今朝の朝会で聞きました, 部長から聞きました, 発表がありました, 聞きました…; bare はい rejected; casual 聞いたよ in no list: she writes です／ます to 田中先輩). know_q (知ってるんですか, 知り合いなんですか, ご存じなんですか, 知っていますか…; どんな人ですか／どんな方ですか → kind_first; casual 知ってるの？ in no list, YAML comment). Probe (real JMdict): 55 answers; two misses on the first run (高橋さんのことご存じなんですか, 高橋さんのこと知っているのですか) were added; now 55/55.
- Plans (not tracked): the wedding outfit (day 104: over the long weekend) | a day trip somewhere near (fits day 111 without naming 月見町 or ハルト).
- Pins/readings: 有給 sense 2 (paid leave), 頼り, 写る, 港 (みなと), 丁寧 sense 2 (careful), 抱え込む sense 2 (take upon oneself); 少しずつ and 年度末 merged.
- validate warnings kept: 四月一日 (merged date), 五年 (number + counter), 頼れる (a hint token, potential of 頼る), せる (causative in the etiquette note).

## Claude review (2026-12-24)

- `kind_first` → `t_know`: the branch said 「私、高橋さんのこと知ってるの」 and the next line again 「うん、知ってるよ」. Now `kind_first` is 「どんな人か？ それがね……。」 and `t_know` opens 「実はね、知ってるの。」 (fits both paths); g-no-question moved to `t_know`.
Set `review: ai-checked`.
