# Review: day84-neighbour-kid

prompt: content/REVIEWING.md · input: review/day84-neighbour-kid.md

No Gemini in Build 12: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles, home 夕方 (ruling 8; C T). She takes the ひなあられ from noon (day84-hina-dolls, every path) to ３０４. 蓮くん sulks (ずるい): why no ひな祭り for boys? She tells him about 子どもの日 (typed); 中島さん: it used to be the boys' day, now it's every child's, and she'll put a small こいのぼり on the balcony in May. They fold an origami お内裏様 and おひな様; 蓮くん gives her his crooked お内裏様. 27 nodes, 17 teach words.
- Sources: all authored (Tatoeba's ひな祭り／子供の日 lines did not fit the speakers); 「失敗したら、もう一度やってごらん」 in a help option is tatoeba:149599 with a clause added, in an option (no source field). Note examples verbatim Tatoeba.
- Grammar: g-te-yaru (new, vault "Vてやります (alaspain tehty teko)"): 中島さん about her own son: 蓮に教えてやってください (answer_q), こいのぼりを出してやるからね (nakajima_kodomo), オムライスを作ってやります (nakajima_thanks). g-te-goran (new, vault "Vてごらん (kokeilepa)"): 中島さん 「よく見てごらん」 (fold_show), her own 「半分に折ってごらん」 (fold_ok narration) and the help options. Review g-to-omou: nakajima_remember and the reply options.
- Deviation from the brief: no 「父親が帰ったら」 line. Day-49 canon mentions no father; introducing an absent father is a story decision I left to the controller.
- Etiquette: taking the paper and folding it all for him (「貸して。私が折ってあげる」; male 僕が) → 蓮くん 「ぼくが作りたかったのに」; help_again offers only the two ways that let him try.
- Flags read: mamemaki_role (oni → 鬼のお姉ちゃん, beans → 一緒に鬼をやっつけた, unset → no callback); hina_doll (bought → next to the ceramic pair; looked／unset → the shelf by the TV). Flags set: none.
- Probe (real JMdict, scratch script outside the repo): 51 answers for answer_q, all as intended: kanji／kana／digits (5月5日, ５月５日), 子ども／子供／こども, plain and polite, with 男の子には／男の子は／蓮くんには, 端午の節句, ～があるじゃない／でしょ; vague 男の子の日もあるよ etc. → answer_vague; rejected ひな祭り, 三月三日, わからない, ないよ, はい, 男の子にはない, 五月三日, こいのぼり, 女の子の日. Engine gap found: digits plus the 子供 spelling in one answer (5月5日は子供の日) were not credited through 子ども, so the cores with 五月五日 also list 子供の日 copies (commented in the YAML).
- Pins: 角 かど sense 1 (option only), ずるい sense 1, ぐちゃぐちゃ sense 2, こいのぼり 1592910 and えらそう 2036550 (both merged in readings), authored glosses for お内裏様／おひな様; readings 五月五日 ごがついつか, 蓮 れん, 描い with base 描く.

## Claude review (2026-12-24)

Read in full; no changes. Set `review: ai-checked`. Accepted: no father line (day 49 canon names none); flag `hina_doll` (bought|looked).
