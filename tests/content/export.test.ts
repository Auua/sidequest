import { beforeAll, describe, expect, it } from 'vitest'
import { compileFixture, compileFixtureResult, fixtureCtx, readFixture } from '../helpers/compile'
import { exportReviewMarkdown, exportReviewMarkdownAll, readingOf } from '../../src/content/review'
import { getTokenizer, tokenize } from '../../src/lang/tokenizer'

beforeAll(async () => {
  await fixtureCtx()
}, 60000)

const yaml = `
id: cold-day
title: 寒い日
review: unreviewed
readings: { 今日: こんにち }
start: hi
nodes:
  hi:
    type: line
    speaker: sato
    text: 今日は寒いですね。
    source: authored
    hints: { ja: 寒いですね。, note: 今日は寒いですね。, en: "It's cold today." }
    next: done
  done: { type: end }
`

const cells = (row: string): string[] => row.split('|').slice(1, -1).map((c) => c.trim())

describe('exportReviewMarkdown (Review Focus 2)', () => {
  it('lists input branch answers with where they lead', async () => {
    const md = exportReviewMarkdown(await compileFixture(readFixture('runner')))
    const base = md.split('\n').find((l) => l.startsWith('| ask (accept) |'))
    const b1 = md.split('\n').find((l) => l.startsWith('| ask (accept, branch 1) |'))
    expect(base && cells(base)[8]).toBe('→ where')
    expect(b1 && cells(b1).slice(2, 4)).toEqual(['お願いします / はい、お願いします', 'おねがいします / はいおねがいします'])
    expect(b1 && cells(b1)[8]).toBe('→ bad')
  })

  it('has a → next column: lines, points and inputs (with branch targets), choice options and branch nodes', async () => {
    const lines = exportReviewMarkdown(await compileFixture(readFixture('runner'))).split('\n')
    const next = (label: string) => {
      const r = lines.find((l) => l.startsWith(`| ${label} |`))
      expect(r, label).toBeDefined()
      return cells(r!)[8]
    }
    expect(next('greet')).toBe('→ ask')
    expect(next('ask')).toBe('→ where; branch 1 → bad; branch 2 → done')
    expect(next('where')).toBe('→ pick')
    expect(next('where (accept)')).toBe('→ pick')
    expect(next('pick')).toBe('')
    expect(next('pick (1)')).toBe('→ gate')
    expect(next('pick (2)')).toBe('→ gate2')
    expect(next('pick (2 etiquette)')).toBe('')
    expect(next('gate')).toBe('→ rel / else → bad')
    expect(next('bad')).toBe('→ done')
    expect(next('done')).toBe('')
    // the source column holds only the source now
    expect(cells(lines.find((l) => l.startsWith('| greet |'))!)[7]).toBe('authored')
    expect(cells(lines.find((l) => l.startsWith('| pick (1) |'))!)[7]).toBe('')
  })

  it('shows the overridden reading in the 読み column', async () => {
    const md = exportReviewMarkdown(await compileFixture(yaml))
    const lines = md.split('\n')
    const header = lines.find((l) => l.startsWith('| node'))
    expect(header && cells(header)).toEqual(['node', 'speaker', '日本語', '読み', 'hints.ja', 'note', 'en', 'source', '→ next'])
    const row = lines.find((l) => l.startsWith('| hi |'))
    expect(row).toBeDefined()
    const c = cells(row!)
    expect(c[1]).toBe('sato')
    expect(c[2]).toBe('今日は寒いですね。')
    expect(c[3]).toBe('こんにちはさむいですね')
    expect(c[6]).toBe("It's cold today.")
    expect(c[7]).toBe('authored')
    expect(c[8]).toBe('→ done')
  })
})

describe('readingOf: Latin-letter phrases', () => {
  it('keeps the space between consecutive Latin words only', async () => {
    const t = await getTokenizer()
    const read = (text: string) => readingOf(tokenize(t, text))
    expect(read('「rainy season」と言う')).toBe('rainy seasonという')
    expect(read('the rainy season')).toBe('the rainy season')
    expect(read('season、 Good luck')).toBe('season Good luck')
    expect(read('JR の 駅')).toBe('JRのえき')
  })
})

describe('exportReviewMarkdownAll: identical profile tables collapse', () => {
  it('a gender-neutral quest gives one table labelled with all four profiles', async () => {
    const quests = await Promise.all((['f-m', 'f-f', 'm-f', 'm-m'] as const).map((p) => compileFixture(yaml, p)))
    const md = exportReviewMarkdownAll(quests)
    expect(md.match(/^## /gm)).toHaveLength(1)
    expect(md).toContain('## 寒い日 (cold-day) — profiles f-m, f-f, m-f, m-m')
    expect(md.match(/^\| hi \|/gm)).toHaveLength(1)
  })

  it('profiles whose variants change the text keep their own table', async () => {
    const quests = await Promise.all((['f-m', 'm-f'] as const).map((p) => compileFixture(readFixture('date-cafe'), p)))
    const md = exportReviewMarkdownAll(quests)
    expect(md.match(/^## /gm)).toHaveLength(2)
    expect(md).toContain('— profile f-m\n')
    expect(md).toContain('— profile m-f\n')
    expect(md).toContain('ごめんな')
  })
})

describe('teach rows show the review card (C1c)', () => {
  it('each teach word is printed as label · reading · gloss', async () => {
    const src = yaml.replace("    next: done\n", "    teach: { words: [今日, 寒い] }\n    next: done\n")
    const { quest, dict } = await compileFixtureResult(src)
    const row = exportReviewMarkdown(quest, [quest.profile], dict).split('\n').find((l) => l.startsWith('| hi (teach)'))!
    expect(cells(row)[2]).toBe('今日 · こんにち · today / 寒い · さむい · cold')
  })
})
