import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { compileNews, splitSentences } from '../../src/content/compiler'
import { exportNewsMarkdown } from '../../src/content/review'
import { loadNews } from '../../src/content/runtime'
import { parseNewsYaml } from '../../src/content/schema'
import type { CharactersSource } from '../../src/content/schema'
import { writeContent } from '../../scripts/lib/write-content'
import { buildContent } from '../../scripts/lib/pipeline'
import { isQuestId } from '../../scripts/lib/quest-id'
import { fixtureCtx } from '../helpers/compile'

const YAML = `day: 4
headline: 駅の近くに新しい店ができました
text: 駅の近くに新しい店ができました。水を売っています。朝から夜まで開いています。
en: A new shop opened near the station. It sells water. It is open from morning to night.
source: authored
review: unreviewed
`

afterEach(() => vi.unstubAllGlobals())

describe('news schema', () => {
  it('parses a valid item', () => {
    const n = parseNewsYaml(YAML)
    expect(n.day).toBe(4)
    expect(n.readings).toEqual({})
  })
  it('rejects {player} in the text', () => {
    expect(() => parseNewsYaml(YAML.replace('水を売っています。', '{player}が来ました。'))).toThrow(/player/)
  })
  it('rejects a source other than authored', () => {
    expect(() => parseNewsYaml(YAML.replace('source: authored', 'source: tatoeba:1'))).toThrow(/source/)
  })
})

describe('compileNews', () => {
  it('splits on 。, keeps punctuation, tokens and readings', async () => {
    const { news, issues } = compileNews(parseNewsYaml(YAML), await fixtureCtx())
    expect(news.id).toBe('news-day4')
    expect(news.sentences.map((s) => s.raw)).toEqual(['駅の近くに新しい店ができました。', '水を売っています。', '朝から夜まで開いています。'])
    expect(news.sentences[1]!.tokens.map((t) => t.reading).join('')).toContain('みず')
    expect(issues.filter((i) => i.level === 'error')).toEqual([])
  })
  it('a readings: override applies', async () => {
    const { news } = compileNews(parseNewsYaml(YAML + 'readings:\n  水: すい\n'), await fixtureCtx())
    expect(news.sentences[1]!.tokens[0]!.reading).toBe('すい')
  })
  it('warns outside 3 to 6 sentences', async () => {
    const { issues } = compileNews(parseNewsYaml(YAML.replace('text: 駅の近くに新しい店ができました。水を売っています。朝から夜まで開いています。', 'text: 水を売っています。')), await fixtureCtx())
    expect(issues).toContainEqual(expect.objectContaining({ level: 'warning', message: expect.stringContaining('1 sentence') }))
  })
  it('the review export lists headline, numbered sentences with readings and English', async () => {
    const { news } = compileNews(parseNewsYaml(YAML), await fixtureCtx())
    const md = exportNewsMarkdown(news)
    expect(md).toContain('Headline: 駅の近くに')
    expect(md).toContain('2. 水を売っています。')
    expect(md).toContain('English: A new shop')
  })
})

const withText = (text: string, extra = '') => parseNewsYaml(YAML.replace(/text: .*\n/, `text: ${text}\n`) + extra)

describe('compileNews coverage', () => {
  it('splits on ！ and ？ and mixed endings', () => {
    expect(splitSentences('水です！本当ですか？はい。終わり')).toEqual(['水です！', '本当ですか？', 'はい。', '終わり'])
    expect(splitSentences('すごい！？はい。')).toEqual(['すごい！？', 'はい。'])
  })
  it('warns above 6 sentences', async () => {
    const { issues } = compileNews(withText('水です。'.repeat(7)), await fixtureCtx())
    expect(issues).toContainEqual(expect.objectContaining({ level: 'warning', message: expect.stringContaining('7 sentence') }))
  })
  it('an unknown word warns "not in dictionary", tagged with the news id', async () => {
    const { issues } = compileNews(withText('ほくほくです。水です。水です。'), await fixtureCtx())
    expect(issues).toContainEqual({ level: 'warning', questId: 'news-day4', message: '"ほくほく" not in dictionary' })
  })
  it('a senses: pin sets the token sense; an unknown id is an error', async () => {
    const ctx = await fixtureCtx()
    const ok = compileNews(withText('お腹が空いた。水です。水です。', 'readings: { 空い: すい }\nsenses: { 空く: { id: 1586265, sense: 2 } }\n'), ctx)
    expect(ok.news.sentences[0]!.tokens.find((t) => t.base === '空く')).toMatchObject({ dictId: '1586265', sense: 1 })
    const bad = compileNews(withText('お腹が空いた。水です。水です。', 'senses: { 空く: 424242 }\n'), ctx)
    expect(bad.issues).toContainEqual(expect.objectContaining({ level: 'error', questId: 'news-day4', message: expect.stringContaining('unknown JMdict id 424242') }))
  })
  it('the export shows an overridden reading', async () => {
    const { news } = compileNews(parseNewsYaml(YAML + 'readings:\n  水: すい\n'), await fixtureCtx())
    expect(exportNewsMarkdown(news)).toContain('すい')
  })
  it('news ids are valid review ids', () => {
    expect(isQuestId('news-day4')).toBe(true)
  })
})

describe('news in the build', () => {
  const setup = (newsDay: number, withDay: boolean) => {
    const root = mkdtempSync(join(tmpdir(), 'sq-news-'))
    writeFileSync(join(root, 'characters.yaml'), 'characters: {}\npartner:\n  male: { name: ハルト }\n  female: { name: ユイ }\n')
    mkdirSync(join(root, 'news'))
    mkdirSync(join(root, 'days'))
    writeFileSync(join(root, 'news', `day${newsDay}.yaml`), YAML.replace('day: 4', `day: ${newsDay}`))
    if (withDay) writeFileSync(join(root, 'days', 'day4.yaml'), 'day: 4\ntitle: x\nslots:\n  - { review: true, location: home, time: 夜 }\n')
    return root
  }
  const ctxOf = async (grammarIds: Set<string>, characters: CharactersSource) => ({ ...(await fixtureCtx()), grammarIds, characters })

  it('compiles the item and keys it by day', async () => {
    const build = await buildContent(setup(4, true), ctxOf)
    expect(build.issues.filter((i) => i.level === 'error')).toEqual([])
    expect(build.news[0]!.result.news.id).toBe('news-day4')
    expect(Object.keys(build.news[0]!.result.dict).length).toBeGreaterThan(0)
  })
  it('writes news/day4.json with the item and its dict', async () => {
    const build = await buildContent(setup(4, true), ctxOf)
    const out = mkdtempSync(join(tmpdir(), 'sq-out-'))
    writeContent(build, out)
    const json = JSON.parse(readFileSync(join(out, 'news', 'day4.json'), 'utf8'))
    expect(json.news.id).toBe('news-day4')
    expect(json.dict).toBeTypeOf('object')
  })
  it('two items for one day are an error', async () => {
    const root = setup(4, true)
    writeFileSync(join(root, 'news', 'day4b.yaml'), YAML)
    const build = await buildContent(root, ctxOf)
    expect(build.issues).toContainEqual(expect.objectContaining({ level: 'error', questId: 'news-day4', message: expect.stringContaining('duplicate news') }))
    expect(build.news).toHaveLength(1)
  })
  it('export-review finds a news item by its id', async () => {
    const build = await buildContent(setup(4, true), ctxOf)
    expect(build.news.filter((n) => n.result.news.id === 'news-day4')).toHaveLength(1)
  })
  it('a day without a day file is an error', async () => {
    const build = await buildContent(setup(4, false), ctxOf)
    expect(build.issues).toContainEqual(expect.objectContaining({ level: 'error', questId: 'news-day4', message: expect.stringContaining('no day file') }))
  })
})

describe('loadNews', () => {
  it('is null for a missing day and requests news/day<N>.json', async () => {
    const f = vi.fn(async (_u: string) => new Response('nope', { status: 404, headers: { 'content-type': 'text/plain' } }))
    vi.stubGlobal('fetch', f)
    expect(await loadNews(99)).toBeNull()
    expect(f.mock.calls[0]![0]).toBe('/content/news/day99.json')
  })
})
