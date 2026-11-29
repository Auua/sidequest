import { beforeAll, describe, expect, it } from 'vitest'
import { compileFixture, fixtureCtx } from '../helpers/compile'
import { exportReviewMarkdown } from '../../src/content/review'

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
  it('shows the overridden reading in the 読み column', async () => {
    const md = exportReviewMarkdown(await compileFixture(yaml))
    const lines = md.split('\n')
    const header = lines.find((l) => l.startsWith('| node'))
    expect(header && cells(header)).toEqual(['node', 'speaker', '日本語', '読み', 'hints.ja', 'note', 'en', 'source'])
    const row = lines.find((l) => l.startsWith('| hi |'))
    expect(row).toBeDefined()
    const c = cells(row!)
    expect(c[1]).toBe('sato')
    expect(c[2]).toBe('今日は寒いですね。')
    expect(c[3]).toBe('こんにちはさむいですね')
    expect(c[6]).toBe("It's cold today.")
    expect(c[7]).toBe('authored')
  })
})
