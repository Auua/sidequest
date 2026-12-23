import { beforeAll, describe, expect, it } from 'vitest'
import { compileDay, compileQuest } from '../../src/content/compiler'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture, compileFixtureResult, fixtureCtx, fixtureDictWithout, readFixture } from '../helpers/compile'

const valid = readFixture('valid')

beforeAll(async () => {
  await fixtureCtx()
}, 60000)

describe('compileQuest', () => {
  it('the valid fixture has no issues', async () => {
    expect((await compileFixtureResult(valid)).issues).toEqual([])
  })

  it('compiles accept answers with reading-normalized forms', async () => {
    const bag = (await compileFixture(valid)).nodes.bag
    expect(bag?.type).toBe('input')
    if (bag?.type !== 'input') return
    expect(bag.accept[0]).toMatchObject({ raw: '大丈夫です', readingNorm: 'だいじょうぶです' })
    expect(bag.accept[1]?.readingNorm).toBe('いいえだいじょうぶです')
    expect(bag.text.raw).toBe('袋はご利用ですか？')
  })

  it('compiles input branch answers like the base accept', async () => {
    const yaml = valid.replace('    next: pick\n', '    next: pick\n    branches:\n      - { accept: [お願いします], next: done }\n')
    const bag = (await compileFixture(yaml)).nodes.bag
    if (bag?.type !== 'input') throw new Error('bag is not an input')
    expect(bag.branches).toHaveLength(1)
    expect(bag.branches?.[0]).toMatchObject({ next: 'done', accept: [{ raw: 'お願いします', readingNorm: 'おねがいします' }] })
    expect((await compileFixture(valid)).nodes.bag).not.toHaveProperty('branches')
  })

  it('pre-expands teach ids', async () => {
    const greet = (await compileFixture(valid)).nodes.greet
    expect(greet?.type === 'line' && greet.teachIds).toEqual(['word:いらっしゃる'])
  })

  it('turns hints, options and etiquette into RichText', async () => {
    const q = await compileFixture(valid)
    const pick = q.nodes.pick
    if (pick?.type !== 'choice') throw new Error('pick is not a choice')
    expect(pick.hints.ja.tokens.length).toBeGreaterThan(0)
    expect(pick.hints.en).toBe('A bag?')
    expect(pick.options[0]?.text.raw).toBe('ありがとうございます。')
    expect(pick.options[1]?.etiquette?.ja.tokens[0]?.surface).toBe('少し')
    expect(pick.options[1]?.etiquette?.en).toBe('A bit casual.')
    expect(q.profile).toBe('f-m')
  })

  it('attaches dict entries referenced by token dictIds', async () => {
    const { quest, dict } = await compileFixtureResult(valid)
    const bag = quest.nodes.bag
    if (bag?.type !== 'input') throw new Error('bag is not an input')
    const fukuro = bag.text.tokens.find((t) => t.surface === '袋')
    expect(fukuro?.dictId).toBeDefined()
    expect(dict[fukuro!.dictId!]?.kanji).toContain('袋')
  })
})

describe('profiles and {player}', () => {
  const date = readFixture('date-cafe')

  it('uses the variant matching the profile', async () => {
    const fm = (await compileFixture(date, 'f-m')).nodes.hi
    const mf = (await compileFixture(date, 'm-f')).nodes.hi
    expect(fm?.type === 'line' && fm.text.raw).toBe('{player}、待った？')
    expect(mf?.type === 'line' && mf.text.raw).toBe('{player}、待った？ごめんな。')
    expect(mf && 'variants' in mf).toBe(false)
  })

  it('inserts a player token and still tokenizes the rest', async () => {
    const hi = (await compileFixture(date, 'f-m')).nodes.hi
    if (hi?.type !== 'line') throw new Error('hi is not a line')
    const [p, comma, matsu] = hi.text.tokens
    expect(p).toEqual({ surface: '{player}', reading: '', base: '{player}', pos: 'player', posDetail: '', content: false, ruby: [] })
    expect(comma?.surface).toBe('、')
    expect(matsu?.base).toBe('待つ')
  })

  it('keeps point accept as region ids', async () => {
    const knee = (await compileFixture(date)).nodes.knee
    expect(knee?.type === 'point' && knee.accept).toEqual(['knee-r'])
  })
})

describe('prefix tokens (接頭詞)', () => {
  const goToken = async (dict?: ReturnType<typeof fixtureDictWithout>) => {
    const r = await compileFixtureResult(valid, 'f-m', dict ? { dict } : {})
    const bag = r.quest.nodes.bag
    if (bag?.type !== 'input') throw new Error('bag is not an input')
    const go = bag.text.tokens.find((t) => t.surface === 'ご')
    expect(go?.pos).toBe('接頭詞')
    return { go: go!, r }
  }

  it('links ご to the pref entry (御), not the num entry (五)', async () => {
    const { go, r } = await goToken()
    expect(go.dictId).toBe('12')
    expect(r.dict['12']?.kanji).toEqual(['御'])
    expect(r.dict['9']).toBeUndefined()
  })

  it('gives ご no dictId and no warning when only the num entry exists', async () => {
    const { go, r } = await goToken(fixtureDictWithout('12'))
    expect(go.dictId).toBeUndefined()
    expect(r.issues).toEqual([])
  })
})

describe('profiles share compiled texts', () => {
  // f-m says お腹が空いた (the pinned 空く); other profiles say こんにちは, so the pin is unused there.
  const yaml = valid
    .replace('review: unreviewed\n', 'review: unreviewed\nreadings: { 空い: すい }\nsenses: { 空く: { id: 1586265, sense: 2 } }\n')
    .replace('    teach: { words: [いらっしゃる] }\n', '    teach: { words: [いらっしゃる] }\n    variants:\n      - when: { player: female }\n        text: お腹が空いた。\n        teach: { words: [空く] }\n')
  const unusedPin = (r: { issues: { message: string }[] }) => r.issues.some((i) => i.message.includes('senses.空く: matches no word'))

  it('each profile gets its own dict and unused-pin warnings, and a reused text equals a cold compile', async () => {
    const ctx = await fixtureCtx()
    for (const order of [['f-m', 'm-m'], ['m-m', 'f-m']] as const) {
      const src = parseQuestYaml(yaml)
      const warm = order.map((p) => compileQuest(src, ctx, p))
      const cold = order.map((p) => compileQuest(parseQuestYaml(yaml), { ...ctx }, p))
      expect(warm).toEqual(cold)
      const fm = warm[order.indexOf('f-m')]!
      const mm = warm[order.indexOf('m-m')]!
      expect(fm.dict['1586265']).toBeDefined()
      expect(mm.dict['1586265']).toBeUndefined()
      expect(unusedPin(fm)).toBe(false)
      expect(unusedPin(mm)).toBe(true)
    }
  })
})

describe('compileDay', () => {
  it('keeps a slot if and the no-walk location in the compiled day', () => {
    const day = parseDayYaml('day: 30\ntitle: x\nslots:\n  - { quest: a, location: away, time: 朝, away: jikka, if: { flag: return_day, notEquals: 28 } }\n  - { review: true, location: away, time: 夜 }\n')
    const compiled = compileDay(day, new Map([['a', ['f-m']]]))
    expect(compiled.slots[0]).toMatchObject({ quest: 'a', location: 'away', away: 'jikka', if: { flag: 'return_day', notEquals: 28 }, profiles: ['f-m'] })
  })
})
