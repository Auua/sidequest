# Review: day153-jikka-evening

prompt: content/REVIEWING.md · input: review/day153-jikka-evening.md

No Gemini in Build 22: the controller does the language review and records it with its decisions below.

## Author notes

- All lines authored (no Tatoeba sentence fitted a family dinner with these facts). 父 polite to everyone (canon), also to ハルト (ご丁寧に…「お父さん」で、かまいませんよ); 母 warm plain casual; おばあちゃん gentle and calls herself おばあちゃん; the player plain casual to the family with no first person, so no male variants are needed; the family use her bare name.
- Canon used: day 98 (the river), day 137 (futon, 客間), day 138 (十九時 → 二十二時十分 on Mon 3 May), day 140 (ハルト's practised greeting, opened with 改めまして because he met 父 at the 改札 this morning), day 147 (川霧 / 最中, 栗羊羹 / 湯のみ, f-m lunch 唐揚げ, the calendar circle).
- New canon (all in docs/canon.md "Day 153 jikka evening"): dinner of たけのこご飯 and 山菜の天ぷら (bamboo shoots dug by お隣のおばさん this morning); 父 has worked thirty years at 町の印刷会社, off until 5 May, has driven the station road daily for thirty years, leaves home at 六時 on Monday; おばあちゃん has lived sixty years in the house; f-m: ハルト's greeting waited until the evening (lunch was a rush), he lives in the same town as the player, sales (営業) at a machine-parts maker for six years; 父 said 「お父さん」 is fine.
- Flags read with fallbacks: gw_temiyage (sake → toast_sake; sweets/unset → toast_sweets), gw_obaachan_gift (yunomi → gift_cup; yokan/unset → gift_yokan). Sets none.
- Target g-te-iru-keireki on father_work (印刷会社に、もう三十年勤めています), obaa_house (この家にもう六十年住んでいる), train_ok (駅までの道は、もう三十年、毎日走っています) — no variants, every profile; f-m also on obaa_reply's variant (もう六年勤めています). Day 114 used a colleague's career on a video call; these are a father's, a grandmother's and (f-m) a boyfriend's life facts at dinner.
- Etiquette: base 「別に。ふつうだよ」 to a grandmother who waited for the day (hedged); f-m: answering a question put to ハルト. obaa_again offers the remaining two. ハルト's own お父さん → お父様 slip is story, not a player choice.
- Typed: train_q (probe 53 answers with the real JMdict: 十九時 / 19時 / kana, with です／の新幹線／発／に出る／ちょうど／で帰る, prefixes うん、 夜(の) 月曜日の／は 帰りは, and 七時 forms accept; 二十二時十分／22時10分に着く, 十時十分に着く, 十時過ぎに着く branch to train_arr; 十時十分, 六時, 二十二時, 十八時, 朝の七時, 十九時半, はい, わからない miss; 19:00 misses too, not a typed form).
- Pins: 最中 1721230/1, 山ほど, たけのこ, 心ばかり, お父様 (entries), 向こう 1277140/3, しっかり 1594400/4, 寄せる 1219560/2, 送る 1402730/2, 営業 1173430/2; authored glosses お隣, 改めまして, 付き合い (お付き合い: a relationship).
- Validate warnings kept: f-m-only nodes unreachable in other profiles; ハルト; merged times; せる (させていただいて); 陽太くん; variant-only pins matching nothing in some profiles.

## Claude review (2026-12-25)

- `h_greet`/`h_fix`: the gift may be sweets for everyone, so ハルト hands it to both parents (お父さんと、お母さんに → お父様と、お母様に).
Set `review: ai-checked`.
