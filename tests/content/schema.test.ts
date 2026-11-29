import { describe, expect, it } from 'vitest'
import { parseDayYaml, parseGrammarYaml, parseQuestYaml } from '../../src/content/schema'

const hints = `{ ja: いりますか？, note: 「ご利用」は「使う」の丁寧な言い方。, en: "Do you need a bag?" }`

const konbini = `
id: day1-konbini
title: コンビニで
review: unreviewed
readings: { 今日: きょう }
start: greet
nodes:
  greet:
    type: line
    speaker: 店員
    text: いらっしゃいませ。
    source: authored
    hints: ${hints}
    teach: { words: [いらっしゃる] }
    next: bag
  bag:
    type: input
    speaker: 店員
    text: 袋はご利用ですか？
    source: tatoeba:12345
    hints: ${hints}
    accept: [大丈夫です, いいえ、大丈夫です]
    next: pick
  pick:
    type: choice
    text: 何か言いますか？
    source: authored
    hints: ${hints}
    options:
      - text: ありがとうございます。
        en: Thank you.
        next: gate
        effects: { flags: { polite: true }, relationships: { clerk: 1 } }
      - text: どうも。
        next: gate
        etiquette: { ja: 少しカジュアルです。, en: A bit casual. }
  gate:
    type: branch
    if: { flag: polite, equals: true }
    then: done
    else: done
  done:
    type: end
`

describe('parseQuestYaml', () => {
  it('parses the konbini example', () => {
    const q = parseQuestYaml(konbini)
    expect(q.nodes.bag?.type).toBe('input')
    expect(q.presentation).toBe('dialogue')
    const greet = q.nodes.greet
    expect(greet?.type === 'line' && greet.style).toBe('speech')
    expect(q.readings).toEqual({ 今日: 'きょう' })
  })

  it('rejects a line without hints.en', () => {
    const bad = konbini.replace(`hints: ${hints}\n    teach`, `hints: { ja: a, note: b }\n    teach`)
    expect(() => parseQuestYaml(bad)).toThrow(/nodes\.greet\.hints\.en/)
  })

  it('rejects source "tatoeba:abc"', () => {
    expect(() => parseQuestYaml(konbini.replace('tatoeba:12345', 'tatoeba:abc'))).toThrow()
  })

  it('rejects review: "done"', () => {
    expect(() => parseQuestYaml(konbini.replace('review: unreviewed', 'review: done'))).toThrow()
  })

  it('accepts a relationship branch condition', () => {
    const q = parseQuestYaml(konbini.replace('if: { flag: polite, equals: true }', 'if: { relationship: clerk, gte: 1 }'))
    expect(q.nodes.gate?.type).toBe('branch')
  })
})

describe('parseDayYaml', () => {
  it('parses a day with a review slot', () => {
    const d = parseDayYaml(`
day: 1
title: 一日目
slots:
  - { quest: day1-morning, location: home, time: 朝 }
  - { review: true, location: home, time: 夜 }
`)
    const slot = d.slots[1]
    expect(slot && 'review' in slot && slot.review).toBe(true)
  })

  it('rejects an unknown time of day', () => {
    expect(() => parseDayYaml(`day: 1\ntitle: x\nslots:\n  - { quest: a, location: home, time: 深夜 }\n`)).toThrow()
  })
})

describe('parseGrammarYaml', () => {
  it('parses a grammar note', () => {
    const g = parseGrammarYaml(`
id: g-masen-ka
title: 誘い
pattern: 〜ませんか
ja: 相手を誘うときに使います。
en: Used to invite someone.
examples:
  - { ja: 一緒に行きませんか。, en: Won't you come with me? }
`)
    expect(g.examples).toHaveLength(1)
  })
})
