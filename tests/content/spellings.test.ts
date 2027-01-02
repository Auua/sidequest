// Typed answers accept other standard spellings of the same words (kana for kanji, JMdict kanji forms for kana).
// Uses the real JMdict (npm run fetch-data); skipped when data/raw is missing.
import { existsSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import type { CompiledAnswer } from '../../src/content/compiled'
import { loadDictIndex, lookup, type DictIndex } from '../../src/lang/dict'
import { matchAnswer } from '../../src/lang/normalize'
import { compileFixtureResult, readFixture } from '../helpers/compile'

const hasData = existsSync('data/raw/jmdict-eng.json') && existsSync('data/raw/kanjidic2-en.json')
const valid = readFixture('valid')
let dict: DictIndex

beforeAll(async () => {
  if (hasData) dict = await loadDictIndex()
}, 120000)

/** Compiles `raw` as an accepted answer through the real compiler and JMdict. */
async function compiled(raw: string, top = ''): Promise<CompiledAnswer> {
  const yaml = valid.replace('review: unreviewed\n', `review: unreviewed\n${top}`).replace('    next: pick\n', `    next: pick\n    branches:\n      - { accept: [${raw}], next: done }\n`)
  const bag = (await compileFixtureResult(yaml, 'f-m', { dict })).quest.nodes.bag
  if (bag?.type !== 'input') throw new Error('bag is not an input')
  const a = bag.branches?.[0]?.accept[0]
  if (!a) throw new Error('no branch')
  return a
}

const typed = async (raw: string, top = '') => {
  const a = await compiled(raw, top)
  return (input: string): boolean => matchAnswer(input, [a])
}

describe.skipIf(!hasData)('typed answers: other spellings of the same words', () => {
  const cases: [string, string[], string[]][] = [
    ['わかりました', ['分かりました', 'わかりました', '解りました', 'わかりまシタ'], ['わかりません', '分かりません']],
    ['分かりました', ['わかりました', '分かりました'], ['わかりません']],
    ['好きです', ['すきです', '好きです', 'すき です'], ['好き', 'すきだ']],
    ['だいじょうぶです', ['大丈夫です', 'だいじょうぶです'], ['大丈夫', 'だいじょぶです']],
    ['がんばります', ['頑張ります'], ['頑張りました']],
    ['毎日あります', ['まいにちあります', '毎日有ります', 'まいにち有ります'], ['毎日ある']],
    ['毎日勉強します', ['まいにち勉強します', '毎日べんきょうします'], ['毎日勉強']],
  ]
  for (const [raw, yes, no] of cases) {
    it(raw, async () => {
      const m = await typed(raw)
      for (const y of yes) expect(m(y), y).toBe(true)
      for (const n of no) expect(m(n), n).toBe(false)
    })
  }

  it('everyday verbs in kana take their kanji though JMdict has homophones', async () => {
    const miru = await typed('みます')
    expect(miru('見ます')).toBe(true)
    expect(miru('診ます')).toBe(false)
    const kuru = await typed('きます')
    expect(kuru('来ます')).toBe(true)
    expect(kuru('着ます')).toBe(false)
    expect((await typed('こない'))('来ない')).toBe(true)
    expect((await typed('くる'))('来る')).toBe(true)
    const kau = await typed('かいます')
    expect(kau('買います')).toBe(true)
    expect(kau('飼います')).toBe(false)
    expect((await typed('くすりがききます'))('薬が聞きます')).toBe(false) // 効く and 聞く are both everyday
    expect((await typed('はなします'))('離します')).toBe(false)
    expect((await typed('たべてみます'))('食べて見ます')).toBe(false) // helper みる stays in kana
    expect((await typed('たべてみます'))('食べてみます')).toBe(true)
    expect((await typed('ほんをよみました'))('本を読みました')).toBe(true) // ほん has no common homophone
    expect((await typed('本をよみました'))('本を読みました')).toBe(true)
  })

  it('ください／くださる take 下さい／下さる', async () => {
    const m = await typed('りんごパンを一つください')
    expect(m('りんごパンを一つ下さい')).toBe(true)
    expect(m('りんごパンを一つください')).toBe(true)
    expect((await typed('見てくださいます'))('見て下さいます')).toBe(true)
    expect((await typed('見てくださって'))('見て下さって')).toBe(true)
    expect((await typed('くださる'))('下さる')).toBe(true)
    expect(m('りんごパンを一つ呉さい')).toBe(false)
  })

  it('いただく takes 頂く', async () => {
    const m = await typed('僭越ながら、乾杯の音頭を取らせていただきます')
    expect(m('僭越ながら、乾杯の音頭を取らせて頂きます')).toBe(true)
    expect(m('僭越ながら、乾杯の音頭を取らせていただきます')).toBe(true)
    expect((await typed('お気持ちだけいただきます'))('お気持ちだけ頂きます')).toBe(true)
    expect((await typed('見ていただけますか'))('見て頂けますか')).toBe(true)
    expect((await typed('見ていただいて'))('見て頂いて')).toBe(true)
    expect((await typed('山頂です'))('山いただきです')).toBe(false)
  })

  it('kana いただけませんか／いただけないでしょうか／いただきたい／お越しいただき ⇄ 頂 spellings, both ways', async () => {
    for (const [kana, kanji] of [
      ['見ていただけませんか', '見て頂けませんか'],
      ['見ていただけないでしょうか', '見て頂けないでしょうか'],
      ['見ていただきたいです', '見て頂きたいです'],
      ['お越しいただき、ありがとうございます', 'お越し頂き、ありがとうございます'],
    ] as const) {
      expect((await typed(kana))(kanji), kanji).toBe(true)
      expect((await typed(kanji))(kana), kana).toBe(true)
      expect((await typed(kana))(kana), kana).toBe(true)
    }
    const m = await typed('見ていただけませんか')
    expect(m('見てくれませんか')).toBe(false)
    expect(m('見て頂けますか')).toBe(false)
  })

  it('kana いただけませんか tokenizes as the same verb as 頂けませんか', async () => {
    const kana = await compiled('見ていただけませんか')
    const kanji = await compiled('見て頂けませんか')
    const v = (a: CompiledAnswer) => a.tokens.find((k) => k.pos === '動詞' && k.base !== '見る')
    expect(v(kana)?.base).toBe('いただける')
    expect(v(kana)?.dictId).toBe(v(kanji)?.dictId)
    expect(kana.tokens.map((k) => k.surface).join('')).toBe('見ていただけませんか')
    // 〜ていただけです (was only watching) is not the verb
    expect((await compiled('見ていただけです')).tokens.some((k) => k.base === 'いただける')).toBe(false)
  })

  it('でしょ ⇄ でしょう, both ways, sentence-final and before か／ね', async () => {
    for (const [full, short] of [
      ['これでいいでしょう', 'これでいいでしょ'],
      ['明日は雨でしょうか', '明日は雨でしょか'],
      ['寒いでしょうね', '寒いでしょね'],
    ] as const) {
      expect((await typed(full))(short), short).toBe(true)
      expect((await typed(short))(full), full).toBe(true)
      expect((await typed(full))(full), full).toBe(true)
    }
    const m = await typed('これでいいでしょう')
    expect(m('これでいいだろう')).toBe(false)
    expect(m('これでいいだろ')).toBe(false)
    expect((await typed('これでいいでしょ'))('これでいいだろう')).toBe(false)
    expect((await typed('これでいいでしょう'))('これでいいです')).toBe(false)
  })

  it('私 ⇄ わたし only (not あたし／僕)', async () => {
    const m = await typed('私は会社員です')
    expect(m('わたしは会社員です')).toBe(true)
    expect(m('私は会社員です')).toBe(true)
    expect(m('あたしは会社員です')).toBe(false)
    expect(m('僕は会社員です')).toBe(false)
    const k = await typed('わたしは会社員です')
    expect(k('私は会社員です')).toBe(true)
    expect(k('あたしは会社員です')).toBe(false)
    expect((await typed('私の本です'))('わたしの本です')).toBe(true)
    expect((await typed('私立の学校です'))('わたしりつの学校です')).toBe(false)
  })

  it('〜とく／〜とけば／〜といて ⇄ 〜ておく forms, both ways; どく ⇄ でおく', async () => {
    for (const [full, short] of [
      ['先に書いておく', '先に書いとく'],
      ['先に書いておけば', '先に書いとけば'],
      ['先に書いておいて', '先に書いといて'],
      ['先に読んでおく', '先に読んどく'],
      ['先に読んでおけば', '先に読んどけば'],
      ['先に読んでおいて', '先に読んどいて'],
      ['資料を送っておきます', '資料を送っときます'],
    ] as const) {
      expect((await typed(full))(short), `${short} for ${full}`).toBe(true)
      expect((await typed(short))(full), `${full} for ${short}`).toBe(true)
      expect((await typed(full))(full), full).toBe(true)
    }
    expect((await typed('先に読んでおく'))('先に読みとく')).toBe(false)
    expect((await typed('先に書いておけば'))('先に書いてしまえば')).toBe(false)
  })

  it('何 takes なに and なん; 暖かい／温かい take あったかい', async () => {
    const m = await typed('それは何ですか')
    expect(m('それはなんですか')).toBe(true)
    expect(m('それはなにですか')).toBe(true)
    expect(m('それは何ですか')).toBe(true)
    expect(m('それはなぜですか')).toBe(false)
    // なんで／なにで are both accepted for 何で
    expect((await typed('何で行きますか'))('なんで行きますか')).toBe(true)
    expect((await typed('暖かいのがいいです'))('あったかいのがいいです')).toBe(true)
    expect((await typed('暖かいのがいいです'))('あたたかいのがいいです')).toBe(true)
    expect((await typed('温かいのがいいです'))('あったかいのがいいです')).toBe(true)
    expect((await typed('暖かくなりました'))('あったかくなりました')).toBe(true)
    expect((await typed('暖かいのがいいです'))('あついのがいいです')).toBe(false)
  })

  it('何 takes the other of なに／なん only where it fits', async () => {
    const days = await typed('何日ぐらい休んだらいいですか')
    expect(days('なんにちぐらい休んだらいいですか')).toBe(true)
    expect(days('なににちぐらい休んだらいいですか')).toBe(false)
    const times = await typed('消しても何回でも戻せます')
    expect(times('消してもなんかいでも戻せます')).toBe(true)
    expect(times('消してもなにかいでも戻せます')).toBe(false)
    const what = await typed('何を買いますか')
    expect(what('なにを買いますか')).toBe(true)
    expect(what('何を買いますか')).toBe(true)
    expect(what('なんを買いますか')).toBe(false)
    expect((await typed('何もないです'))('なんもないです')).toBe(true) // colloquial なんも
    expect((await typed('何線に乗るの'))('なんせんに乗るの')).toBe(false)
  })

  it('何 takes なん before split copula/particle tokens; なにで／なにご still match', async () => {
    for (const [raw, ok] of [
      ['何だろう', 'なんだろう'], ['何でしたか', 'なんでしたか'], ['何という店ですか', 'なんという店ですか'],
      ['何じゃない', 'なんじゃない'], ['何ぐらいかかりますか', 'なんぐらいかかりますか'], ['何ていう名前ですか', 'なんていう名前ですか'],
    ] as const) {
      expect((await typed(raw))(ok), ok).toBe(true)
      expect((await typed(raw))(raw), raw).toBe(true)
    }
    expect((await typed('何で行きますか'))('なにで行きますか')).toBe(true)
    expect((await typed('何語で話しますか'))('なにごで話しますか')).toBe(true)
    // still rejected
    expect((await typed('何を買いますか'))('なんを買いますか')).toBe(false)
    expect((await typed('何が好きですか'))('なんが好きですか')).toBe(false)
    expect((await typed('何に乗りますか'))('なんに乗りますか')).toBe(false)
    expect((await typed('何日ぐらい休みますか'))('なににちぐらい休みますか')).toBe(false)
    expect((await typed('何線に乗るの'))('なんせんに乗るの')).toBe(false)
  })

  it('a readings:-pinned kanji clock time or duration takes digits', async () => {
    const t = await typed('二時十分に着きます', 'readings: { 二時十分: にじじゅっぷん }\n')
    expect(t('2時10分に着きます')).toBe(true)
    expect(t('二時十分に着きます')).toBe(true)
    expect(t('にじじゅっぷんにつきます')).toBe(true)
    expect(t('2時11分に着きます')).toBe(false)
    expect(t('3時10分に着きます')).toBe(false)
    const h = await typed('四時間かかります', 'readings: { 四時間: よじかん }\n')
    expect(h('4時間かかります')).toBe(true)
    expect(h('四時間かかります')).toBe(true)
    expect(h('よじかんかかります')).toBe(true)
    expect(h('5時間かかります')).toBe(false)
    const plain = await typed('三時なら十分です', 'readings: { 十分: じゅうぶん }\n')
    expect(plain('3時なら10分です')).toBe(false)
  })

  it('おせち is one noun with a dictionary sense', async () => {
    const result = await compileFixtureResult(valid.replace('review: unreviewed\n', 'review: unreviewed\n').replace('    next: pick\n', '    next: pick\n    branches:\n      - { accept: [おせちを作ります], next: done }\n'), 'f-m', { dict })
    const bag = result.quest.nodes.bag
    if (bag?.type !== 'input') throw new Error('bag is not an input')
    const toks = bag.branches![0]!.accept[0]!.tokens
    expect(toks.map((t) => t.surface)).toContain('おせち')
    expect(toks.find((t) => t.surface === 'おせち')).toMatchObject({ base: 'おせち', pos: '名詞' })
    expect(lookup(dict, 'おせち', 'おせち')?.senses.length).toBeGreaterThan(0)
    expect(matchAnswer('おせちを作ります', [bag.branches![0]!.accept[0]!])).toBe(true)
  })

  it('おせち stays one noun when kuromoji glues a particle onto it (おせちの)', async () => {
    const result = await compileFixtureResult(valid.replace('    next: pick\n', '    next: pick\n    branches:\n      - { accept: [おせちの黒豆を食べます], next: done }\n'), 'f-m', { dict })
    const bag = result.quest.nodes.bag
    if (bag?.type !== 'input') throw new Error('bag is not an input')
    const toks = bag.branches![0]!.accept[0]!.tokens
    expect(toks.map((t) => t.surface).slice(0, 2)).toEqual(['おせち', 'の'])
    expect(toks[1]).toMatchObject({ pos: '助詞' })
  })

  it('a readings:-pinned kanji date takes digits', async () => {
    const ny = await typed('一月一日は休みです', 'readings: { 一月一日: いちがつついたち }\n')
    expect(ny('1月1日は休みです')).toBe(true)
    expect(ny('一月一日は休みです')).toBe(true)
    expect(ny('いちがつついたちは休みです')).toBe(true)
    expect(ny('1月2日は休みです')).toBe(false)
    const enough = await typed('三時なら十分です', 'readings: { 十分: じゅうぶん }\n')
    expect(enough('3時なら10分です')).toBe(false)
    const eve = await typed('十二月二十四日です', 'readings: { 十二月二十四日: じゅうにがつにじゅうよっか }\n')
    expect(eve('12月24日です')).toBe(true)
    expect(eve('12月23日です')).toBe(false)
  })

  it('kanji numerals also take digits and kana', async () => {
    const m = await typed('二十枚ぐらい要ります')
    expect(m('20枚ぐらい要ります')).toBe(true)
    expect(m('２０枚ぐらい要ります')).toBe(true)
    expect(m('にじゅうまいぐらい要ります')).toBe(true)
    expect(m('二十枚ぐらい要ります')).toBe(true)
    expect(m('21枚ぐらい要ります')).toBe(false)
    const l = await typed('四十五リットルのごみ袋')
    expect(l('45リットルのごみ袋')).toBe(true)
    expect(l('４５リットルのごみ袋')).toBe(true)
    expect(l('44リットルのごみ袋')).toBe(false)
    expect((await typed('一つください'))('1つください')).toBe(true)
    expect((await typed('一つください'))('ひとつください')).toBe(true)
    expect((await typed('一人で行きます'))('ひとりでいきます')).toBe(true) // readings of 一つ／一人 unaffected
  })

  it('a run of kanji numerals takes only its whole number: 101時間 and 10一時間 are not 十一時間', async () => {
    for (const top of ['', 'readings: { 一時間: いちじかん }\n']) {
      const h = await typed('十一時間かかります', top)
      expect(h('101時間かかります'), top).toBe(false)
      expect(h('10一時間かかります'), top).toBe(false)
      expect(h('十1時間かかります'), top).toBe(false)
      expect(h('11時間かかります'), top).toBe(true)
      expect(h('十一時間かかります'), top).toBe(true)
      expect(h('じゅういちじかんかかります'), top).toBe(true)
    }
    expect((await typed('二十一枚あります'))('201枚あります')).toBe(false)
    expect((await typed('二十一枚あります'))('21枚あります')).toBe(true)
  })

  it('百一時間 with readings: 一時間 is 101時間 and ひゃくいちじかん; 千一時間 is 1001時間', async () => {
    const top = 'readings: { 一時間: いちじかん }\n'
    const h = await typed('百一時間かかります', top)
    expect(h('101時間かかります')).toBe(true)
    expect(h('１０１時間かかります')).toBe(true)
    expect(h('百一時間かかります')).toBe(true)
    expect(h('ひゃくいちじかんかかります')).toBe(true)
    expect(h('1001時間かかります')).toBe(false)
    expect(h('せんいちじかんかかります')).toBe(false)
    expect(h('100一時間かかります')).toBe(false)
    const k = await typed('千一時間かかります', top)
    expect(k('1001時間かかります')).toBe(true)
    expect(k('せんいちじかんかかります')).toBe(true)
    expect(k('101時間かかります')).toBe(false)
    const n = await typed('二百一時間かかります', top)
    expect(n('201時間かかります')).toBe(true)
    expect(n('にひゃくいちじかんかかります')).toBe(true)
    expect(n('2001時間かかります')).toBe(false)
  })

  it('十一 to 十九 and 二十一 take digits with every counter (11時間, 11人, 11月, 11日)', async () => {
    const h = await typed('十一時間かかります')
    expect(h('11時間かかります')).toBe(true)
    expect(h('１１時間かかります')).toBe(true)
    expect(h('十一時間かかります')).toBe(true)
    expect(h('じゅういちじかんかかります')).toBe(true)
    expect(h('12時間かかります')).toBe(false)
    expect(h('10時間かかります')).toBe(false)
    expect(h('1時間かかります')).toBe(false)
    const twelve = await typed('十二時間かかります')
    expect(twelve('12時間かかります')).toBe(true)
    expect(twelve('11時間かかります')).toBe(false)
    expect((await typed('十一人います'))('11人います')).toBe(true)
    expect((await typed('十一人います'))('12人います')).toBe(false)
    expect((await typed('十一月に行きます'))('11月に行きます')).toBe(true)
    expect((await typed('十一月に行きます'))('12月に行きます')).toBe(false)
    expect((await typed('十一日に行きます'))('11日に行きます')).toBe(true)
    expect((await typed('十一日に行きます'))('12日に行きます')).toBe(false)
    expect((await typed('十九枚あります'))('19枚あります')).toBe(true)
    expect((await typed('二十一枚あります'))('21枚あります')).toBe(true)
    expect((await typed('二十一枚あります'))('20枚あります')).toBe(false)
    expect((await typed('十一時に起きます'))('11時に起きます')).toBe(true)
    expect((await typed('十一時に起きます'))('12時に起きます')).toBe(false)
  })

  it('a readings:-pinned 一時間 elsewhere does not stop 十一時間 and 二十一時間 taking digits', async () => {
    const top = 'readings: { 一時間: いちじかん }\n'
    const h = await typed('十一時間ぐらいです', top)
    expect(h('11時間ぐらいです')).toBe(true)
    expect(h('１１時間ぐらいです')).toBe(true)
    expect(h('十一時間ぐらいです')).toBe(true)
    expect(h('12時間ぐらいです')).toBe(false)
    expect(h('10時間ぐらいです')).toBe(false)
    expect(h('1時間ぐらいです')).toBe(false)
    const twelve = await typed('十二時間ぐらいです', top)
    expect(twelve('12時間ぐらいです')).toBe(true)
    expect(twelve('11時間ぐらいです')).toBe(false)
    const tw = await typed('二十一時間です', top)
    expect(tw('21時間です')).toBe(true)
    expect(tw('20時間です')).toBe(false)
    expect(tw('2時間です')).toBe(false)
    const one = await typed('一時間です', top)
    expect(one('1時間です')).toBe(true)
    expect(one('11時間です')).toBe(false)
    const date = await typed('十一月一日です', 'readings: { 一月一日: いちがつついたち, 十一月一日: じゅういちがつついたち }\n')
    expect(date('11月1日です')).toBe(true)
    expect(date('11月2日です')).toBe(false)
    expect(date('1月1日です')).toBe(false)
  })

  it('a readings:-merged counter takes digits: 一通 ⇄ 1通, 一枚, 一本, 一個, 一人, 二通 (with negatives)', async () => {
    const top = 'readings: { 一通: いっつう, 二通: につう, 一枚: いちまい, 一本: いっぽん, 一個: いっこ, 一人: ひとり, 三枚: さんまい }\n'
    const t1 = await typed('一通です', top)
    expect(t1('1通です')).toBe(true)
    expect(t1('１通です')).toBe(true)
    expect(t1('一通です')).toBe(true)
    expect(t1('いっつうです')).toBe(true)
    expect(t1('2通です')).toBe(false)
    expect(t1('11通です')).toBe(false)
    expect(t1('1枚です')).toBe(false)
    const t2 = await typed('二通お願いします', top)
    expect(t2('2通お願いします')).toBe(true)
    expect(t2('1通お願いします')).toBe(false)
    const t3 = await typed('三通です')
    expect(t3('3通です')).toBe(true)
    expect(t3('2通です')).toBe(false)
    expect((await typed('一枚です', top))('1枚です')).toBe(true)
    expect((await typed('一枚です', top))('2枚です')).toBe(false)
    expect((await typed('三枚です', top))('3枚です')).toBe(true)
    expect((await typed('三枚です', top))('2枚です')).toBe(false)
    expect((await typed('一本です', top))('1本です')).toBe(true)
    expect((await typed('一本です', top))('2本です')).toBe(false)
    expect((await typed('一個です', top))('1個です')).toBe(true)
    expect((await typed('一個です', top))('2個です')).toBe(false)
    expect((await typed('一人です', top))('1人です')).toBe(true)
    expect((await typed('一人です', top))('2人です')).toBe(false)
  })

  it('kanji numerals become digits only as numbers: not inside 十分, not as another reading of 一日', async () => {
    const enough = await typed('お酒はあまり強くないので、もう十分です')
    expect(enough('お酒はあまり強くないので、もう十分です')).toBe(true)
    expect(enough('おさけはあまりつよくないので、もうじゅうぶんです')).toBe(true)
    expect(enough('お酒はあまり強くないので、もう10分です')).toBe(false)
    expect(enough('おさけはあまりつよくないので、もうじゅっぷんです')).toBe(false)
    const day = await typed('土曜日一日でやろうと思っている')
    expect(day('どようびいちにちでやろうとおもっている')).toBe(true)
    expect(day('土曜日1日でやろうと思っている')).toBe(true)
    expect(day('どようびついたちでやろうとおもっている')).toBe(false)
    expect((await typed('精一杯がんばります'))('精1杯がんばります')).toBe(false)
    // 十分 read じゅうぶん (readings:) stays as written; another number in the answer still takes digits
    const both = await typed('三時なら十分です', 'readings: { 十分: じゅうぶん }\n')
    expect(both('3時なら十分です')).toBe(true)
    expect(both('3時なら10分です')).toBe(false)
    // kuromoji's plain さんじゅうふん is still corrected by the counter rule
    const half = await typed('三十分ぐらいかかります')
    expect(half('30分ぐらいかかります')).toBe(true)
    expect(half('さんじゅっぷんぐらいかかります')).toBe(true)
  })

  it('a kana word with common homophones gets no kanji spelling unless pinned with senses:', async () => {
    expect((await typed('すきです'))('好きです')).toBe(false) // すき: 好き, 隙, 鋤 ...
    expect((await typed('すきです'))('隙です')).toBe(false)
    const pinned = await typed('すきです', 'senses: { すき: { id: 1277450 } }\n')
    expect(pinned('好きです')).toBe(true)
    expect(pinned('隙です')).toBe(false)
    const hashi = await typed('はしです')
    expect(hashi('橋です')).toBe(false)
    expect(hashi('箸です')).toBe(false)
  })

  it('skips the listed wrong-word kanji forms (甘い for うまい, 臭い for におい)', async () => {
    const umaku = await typed('うまく言えた')
    expect(umaku('上手く言えた')).toBe(true)
    expect(umaku('甘く言えた')).toBe(false)
    const nioi = await typed('シナモンのいい匂いがします')
    expect(nioi('シナモンのいいにおいがします')).toBe(true)
    expect(nioi('シナモンのいい臭いがします')).toBe(false)
    expect((await typed('ほかにありますか'))('他にありますか')).toBe(true)
    // only the listed wrong-word forms: real spellings still match
    expect((await typed('熱があって体がだるいです'))('熱があって身体がだるいです')).toBe(true)
    expect((await typed('来年はもっといい年になります'))('来年はもっといい歳になります')).toBe(true)
    expect((await typed('税込みで330円です'))('税込で330円です')).toBe(true)
    expect((await typed('着払いでお願いします'))('着払でお願いします')).toBe(true)
    expect((await typed('定時で上がる'))('定時で上る')).toBe(false)
  })

  it('does not accept a different word with the same reading', async () => {
    const m = await typed('橋です')
    expect(m('はしです')).toBe(true)
    expect(m('箸です')).toBe(false)
  })

  it('accepts 分りました: JMdict lists 分る as a form of 分かる (no rare/search-only tag)', async () => {
    expect((await typed('わかりました'))('分りました')).toBe(true)
  })

  it('skips search-only kanji forms (理解る is sK)', async () => {
    expect((await typed('わかりました'))('理解りました')).toBe(false)
  })

  it('particles must still be present', async () => {
    const m = await typed('日本語が好きです')
    expect(m('にほんごがすきです')).toBe(true)
    expect(m('日本語がすきです')).toBe(true)
    expect(m('日本語好きです')).toBe(false)
    expect(m('にほんごすきです')).toBe(false)
  })

  it('kana いい takes 良い (JMdict files いい as a kana-only entry); よく／よかった take 良く／良かった', async () => {
    const ii = await typed('いいです')
    expect(ii('良いです')).toBe(true)
    expect(ii('いいです')).toBe(true)
    expect(ii('好いです')).toBe(false)
    expect((await typed('いいですね'))('良いですね')).toBe(true)
    expect((await typed('よくねました'))('良く寝ました')).toBe(true)
    expect((await typed('よくないです'))('良くないです')).toBe(true)
    expect((await typed('よかったです'))('良かったです')).toBe(true)
    expect((await typed('良かったです'))('よかったです')).toBe(true)
  })

  it('the ほう of 〜たほうがいい takes 方; other ほう homophones do not', async () => {
    const m = await typed('行ったほうがいいです')
    expect(m('行った方がいいです')).toBe(true)
    expect(m('行った方が良いです')).toBe(true)
    expect(m('いったほうがいいです')).toBe(true)
    expect(m('行った報がいいです')).toBe(false)
    expect((await typed('こっちのほうがいい'))('こっちの方がいい')).toBe(true)
  })

  it('いただく and いたす take 頂く and 致す (not the rare 戴く), also after て', async () => {
    expect((await typed('いただきます'))('頂きます')).toBe(true)
    expect((await typed('いただきます'))('戴きます')).toBe(false)
    expect((await typed('いただけますか'))('頂けますか')).toBe(true)
    expect((await typed('いたします'))('致します')).toBe(true)
    expect((await typed('失礼いたします'))('失礼致します')).toBe(true)
    expect((await typed('よろしくお願いいたします'))('宜しくお願い致します')).toBe(true)
    expect((await typed('おしえていただけますか'))('教えて頂けますか')).toBe(true) // いただく is exempt like くださる
  })

  it('full-width brackets in the typed answer are ignored', async () => {
    const m = await typed('はい')
    expect(m('（はい）')).toBe(true)
    expect(m('【はい】')).toBe(true)
  })

  it('digits combine with other spellings in one answer (5月5日は子供の日)', async () => {
    const pinned = 'readings:\n  五月五日: ごがついつか\n  子どもの日: こどものひ\n'
    for (const top of [pinned, '']) {
      const m = await typed('五月五日は子どもの日', top)
      for (const y of ['5月5日は子供の日', '5月5日はこどもの日', '5月5日は子どもの日', '５月５日は子供の日', '五月五日は子供の日', 'ごがついつかは子供の日']) expect(m(y), `${top ? 'pinned ' : ''}${y}`).toBe(true)
      for (const n of ['5月6日は子供の日', '6月5日は子供の日', '5月5日は大人の日', '55は子供の日']) expect(m(n), n).toBe(false)
    }
    const people = await typed('三人の子どもがいます')
    for (const y of ['3人の子供がいます', '3にんの子供がいます', '三人の子供がいます']) expect(people(y), y).toBe(true)
    expect(people('4人の子供がいます')).toBe(false)
    const bottles = await typed('三本ください')
    expect(bottles('3本下さい')).toBe(true)
    expect(bottles('4本下さい')).toBe(false)
  })

  it('13名 is credited for 十三名, alone and beside a date and a time (3月5日、19時から13名)', async () => {
    const alone = await typed('十三名です')
    for (const y of ['13名です', '１３名です', 'じゅうさん名です', 'じゅうさんめいです', '十三名です']) expect(alone(y), y).toBe(true)
    for (const n of ['12名です', '13人です']) expect(alone(n), n).toBe(false)
    for (const top of ['', 'readings:\n  三月五日: さんがついつか\n  十三名: じゅうさんめい\n']) {
      const m = await typed('三月五日、十九時から十三名でお願いします', top)
      for (const y of ['3月5日、19時から13名でお願いします', '三月五日、十九時から13名でお願いします', '3月5日、19時から十三名でお願いします']) expect(m(y), `${top ? 'pinned ' : ''}${y}`).toBe(true)
      for (const n of ['3月5日、19時から12名でお願いします', '3月6日、19時から13名でお願いします', '3月5日、18時から13名でお願いします']) expect(m(n), n).toBe(false)
    }
  })

  it('stores no segs when the whole answer has one spelling', async () => {
    expect((await compiled('はい')).segs).toBeUndefined()
  })
})

describe.skipIf(!hasData)('popup links of kana function words', () => {
  const tok = async (raw: string, surface: string) => {
    const t = (await compiled(raw)).tokens.find((x) => x.surface === surface)
    if (!t) throw new Error(`no ${surface} in ${raw}`)
    return t
  }

  it('ほう (名詞・非自立) links to 方, with the comparison sense before が', async () => {
    expect(await tok('行ったほうがいい', 'ほう')).toMatchObject({ dictId: '1516930', sense: 4 })
    const eki = await tok('駅のほうに行きます', 'ほう')
    expect(eki.dictId).toBe('1516930')
    expect(eki.sense).toBeUndefined()
  })

  it('kana いい that kuromoji reads as 言う is the adjective いい when the verb stem cannot stand there', async () => {
    for (const raw of ['ちょうどいい', 'これでもいいです', 'ちょっといい？', 'いけるといいね']) {
      expect(await tok(raw, 'いい'), raw).toMatchObject({ base: 'いい', pos: '形容詞', dictId: '2820690' })
    }
    expect(await tok('田中といいます', 'いい')).toMatchObject({ base: 'いう', pos: '動詞' })
  })

  it('kana いう links to 言う, not 結う (in any inflection)', async () => {
    expect(await tok('先生にいうよ', 'いう')).toMatchObject({ dictId: '1587040' })
    // kuromoji keeps the quoting という as one particle (助詞): no popup entry, never 結う
    expect((await tok('田中という人', 'という')).dictId).toBeUndefined()
    expect(await tok('田中といいます', 'いい')).toMatchObject({ dictId: '1587040' })
    expect(await tok('なんていった？', 'いっ')).toMatchObject({ base: 'いう', dictId: '1587040' })
    expect(await tok('ゆっくりいってください', 'いっ')).toMatchObject({ dictId: '1587040' })
  })
})

describe('matchAnswer with segs: speed', () => {
  it('3000 answers × 50 inputs: no pathological slowdown (measured a few ms)', () => {
    const answers = Array.from({ length: 3000 }, (_, i) => ({
      raw: `${i}`,
      norm: `毎日${i}ばんめ`,
      readingNorm: `まいにち${i}ばんめ`,
      segs: [['毎日', 'まいにち'], [`${i}`], ['番目', 'ばんめ']],
    }))
    const inputs = Array.from({ length: 50 }, (_, i) => `まいにち${i * 7}番目です`)
    const t0 = performance.now()
    for (const s of inputs) matchAnswer(s, answers)
    // Measured at a few ms; the bound only catches a pathological slowdown, not a busy machine.
    expect(performance.now() - t0).toBeLessThan(2000)
    expect(matchAnswer('まいにち2999番目', answers)).toBe(true)
  })
})
