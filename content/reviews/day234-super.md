# Review: day234-super

prompt: content/REVIEWING.md · input: review/day234-super.md

No Gemini in Build 34: the controller does the language review and records it with its decisions below.

## Author notes

- All profiles; slot super 夕方 六時半, Wed 21 July, 土用の丑の日 (ruling 4; C T; news 234). 24 nodes, no variants (the player polite, no first person but 私 in narration).
- **Setting:** 中村さん's words at lunch (day234-office-rules) send her in. The 古紙 morning (controller ruling: 七時〜八時半) is one line (n_koshi: newspapers out at 七時).
- **The うなぎ stand (new canon):** 【本日　土用の丑の日】 国産 一尾 三千二百八十円／台湾産 一尾 千九百八十円／きざみうなぎ 一パック 八百八十円, ※数に限りがございます. Prices are my call for a town supermarket in 2027 (国産 kabayaki at supermarkets ran about 2,500–3,500円 in recent years; imports cheaper). 台湾産 links to 林さん's remark (eel ponds near her town).
- **Slip:** c_wait option 3, asking the 店員 to keep one aside while she shops (取り置き on a queue day) → tenin_slip → c_wait_again (two options). Different from day212's queue-jumping slip. Etiquette note hedged (usually).
- **Typed q_which:** 国産 (→ next: the last one) | 台湾産 (→ tenin_taiwan → n_lin) | きざみ (→ tenin_kizami); all fine, not tracked. Probe with the real JMdict: 64 inputs. As expected: 国産／国産で／こくさんで／国産をください／国産にします／国産でいいです／国産にしようかな／最後の一尾をください／最後の1尾をください／さいごのいちびをください／それをください／日本のをください／国産のかば焼きをください → next; 台湾産／たいわんさんをください／台湾のをください／安い方をください／台湾産のをお願いします → tenin_taiwan; きざみ／刻みで／刻みうなぎをください／きざみにしようかな → tenin_kizami. Misses (intended): 両方ください, はい, いいえ, 三千二百八十円, 中国産をください, うなぎをください (not a choice), 国産じゃないほう, 大丈夫です, 国産をふたつください (there is one). 両方 is not offered (one person; ambiguous with the last one).
- **Targets** (all-profile nodes, no variants; the test checks every profile):
  - g-arimashita-hakken: tenin_found (the 店員 at the box at the back: あ、ありました！ 国産が、一尾だけありました), n_home (パックの裏に、タレと山椒の小さな袋があった: plain narration, the note's あった form). New vs day27 and day192 (keys).
  - g-sou-desu-yousou: woman_line (この列だと、あと十分はかかりそうですね), n_look (タレがつやつやしていて、とてもおいしそうだ), n_pan (おいしそうなにおい: the note's before-a-noun form); also close (夏を乗り切れそうだ, not taught). New vs day40.
- Pins: 古紙 1659930, お年寄り 2859199, 蒲焼 1209050, 国産 1286590, 最後尾 2134380, 山椒 1303250, タレ 1370860/1 (sauce, not a TV personality), つやつや 1598100, 奥 1179320/1, わずか 1240750/1, 身 1365520/4 (meat of a fish), 寄る 1219680/3; glosses きざみうなぎ, 取り置き (JMdict 2475930 is too general; reading pinned with base 取り置き so the card is the noun とりおき). Readings: 一尾 いちび, 十分 じゅっぷん (noun), the prices.
- validate warnings kept: 六時半, 十五分, the merged prices, 一パック (not taught), きざみうなぎ (glossed), 取り置く／せる／お待ち／買える (polite and potential forms in 店員 lines).
- Sources: authored.

## Claude review (2026-12-28)

Read in full. No changes. 土用の丑の日 Wed 21 July and the 古紙 morning agree with the rulings; prices are new canon. Set `review: ai-checked`.
