# Review: day217-ume-jam

prompt: content/REVIEWING.md · input: review/day217-ume-jam.md

No Gemini in Build 31: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; home 夕方, Sun 4 July, 三時 at 佐藤さん's ３０６ (ruling 8; controller ruling: 佐藤さん and 蓮くん only; 美和さん has her cooking class). 28 nodes. Variants: open (f-m: back from 若葉台 at ten to three) and ren_hi (male players: お兄ちゃん); no target node has a variant.
- The plums are the twenty-odd left from the player's 梅シロップ (canon 202), frozen on day 206; the player brings a jar she boiled that morning (day 213). 中島さん fetches 蓮くん at 五時 (narrated only). Syrup plums are already sweet, so 佐藤さん's sugar is 三割 of the stoned fruit (scale: 二百グラム → 六十グラム, typed). Method (common home recipe for leftover syrup plums): simmer just covered in water over low heat till plump (~十分), cool a little, stones out by hand (蓮くん: ぬるぬる), sugar in, stir with a 木べら about 二十分 without catching; into the jar hot, lid tight, upside down.
- Slip: c_aji option 3 (tasting straight off the 木べら that goes back in the pot) → slip_reply (味見は、この小皿でね) → c_aji_again. Etiquette note hedged (small plate or separate spoon; more so in someone else's kitchen). Different from day196's slip (offering 蓮くん soda without asking 中島さん).
- 蓮くん's taste echoes canon 196 (あまい！ ちょっと、すっぱい！ でも、おいしい！), now with くて. The jar is the player's (they were her plums); the rest in small jars for 蓮くん and 美和, who drops in at about 五時 after her class (matches day217-miwa-line for the other profiles; for f-m it is news). Label 「梅ジャム　七月四日」, front of her fridge. Still cloudy (news 217: rain only from the night).
- Targets (main home for the day; all-profile nodes, no variants; the test checks every profile has the same text):
  - g-kara-tsukurareru: sato_kara (ジャムはね、果物とお砂糖から作られるのよ — answering 蓮くん's なにからできてるの？), sato_syrup (梅シロップも、梅と氷砂糖から作られるでしょう — why less sugar). New vs day17, day146, day181.
  - g-te-kara: sato_wash (梅をさわるのは、手を洗ってからね), sato_tane (やわらかくなってから、種を取るの…少し冷ましてからね), sato_mix (お砂糖を入れてから、木べらで混ぜて). New vs day4, day38, day177.
  - g-kute-de: sato_kute (一度凍らせた梅は、やわらかくて、種がすぐ取れる — reason → result she can't help), n_smell (甘くて、すっぱい匂い — two qualities), ren_taste (あまくて、ちょっとすっぱい！ — a child). New vs day14, day27, day113.
- Typed q_sugar (real dictionary, 40 answers): 六十グラム／60グラム／６０グラム／ろくじゅうぐらむ／60g with です, ですね, かな, ですか, でしょうか, ぐらい(です), くらい(です／ですか), 入れます／入れる, でいいですか, にします; bare 六十／60 (です, ですね); with 梅の三割だから／三割だから／二百グラムの三割だから in front; fillers — accepted. 百, 二百, 三十, 六百, 六, 七十, 五十, 百六十グラム, 三割, 二百 rejected.
- Pins: 種 1328820 (たね), 冷ます 1556740/1, つぶす 1433820/1, ぬるぬる 1009870/1, 三割 2856281, 木べら 2154600, 焦がす 1350710, 小皿 1348150, 戻す 1535850/1, 味見 1722300, 見合わせる 1259570/1, 逆さま 1593650, さわる 1357980/1 (触る, not 障る), 寄る 1219680/3, はかり 1474220 (with a readings base so it is the noun, not はかる), しわしわ, 凍る, 果物, 煮沸, 鳴らす 1532880/1; glosses ふっくら (JMdict's first sense is "fully, luxuriantly"), 梅シロップ, 梅ジャム.
- Sources: authored.

## Claude review (2026-12-27)

Read in full. Changes to agree with day213-sato: the player brings the washed jar and the still-frozen 梅 (not a jar boiled at home, and not 佐藤さん's freezer); 瓶の煮沸は、佐藤さんの台所でする約束だ keeps the teach word 煮沸 (EN updated). The 30% sugar sum (200 g → 60 g) is right. Set `review: ai-checked`.
