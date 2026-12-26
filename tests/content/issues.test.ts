import { beforeAll, describe, expect, it } from 'vitest'
import { compileFixtureResult, fixtureCtx, readFixture } from '../helpers/compile'
import { checkDay } from '../../src/content/issues'
import { parseDayYaml } from '../../src/content/schema'
import type { Issue } from '../../src/content/compiled'

const valid = readFixture('valid')

beforeAll(async () => {
  await fixtureCtx()
}, 60000)

/** Replace exactly one occurrence, so a typo in a test can't silently do nothing. */
function mutate(src: string, from: string, to: string): string {
  expect(src.split(from)).toHaveLength(2)
  return src.replace(from, to)
}

async function issuesOf(yaml: string): Promise<Issue[]> {
  return (await compileFixtureResult(yaml)).issues
}

function expectOne(issues: Issue[], level: Issue['level'], fragment: string): Issue {
  expect(issues, JSON.stringify(issues, null, 1)).toHaveLength(1)
  const [i] = issues
  expect(i?.level).toBe(level)
  expect(i?.message).toContain(fragment)
  return i!
}

describe('graph checks', () => {
  it('next pointing at a missing node', async () => {
    const i = expectOne(await issuesOf(mutate(valid, 'next: gate\n        effects', 'next: nowhere\n        effects')), 'error', 'unknown node')
    expect(i.nodeId).toBe('pick')
  })

  it('then/else pointing at a missing node', async () => {
    expectOne(await issuesOf(mutate(valid, 'else: done', 'else: gone')), 'error', 'unknown node')
  })

  it('missing start', async () => {
    expectOne(await issuesOf(mutate(valid, 'start: greet', 'start: nope')), 'error', 'unknown node')
  })

  it('no reachable end', async () => {
    const loop = mutate(valid, 'done:\n    type: end', 'done:\n    type: branch\n    if: { flag: polite }\n    then: greet\n    else: greet')
    expectOne(await issuesOf(loop), 'error', 'no reachable end')
  })

  it('unreachable node', async () => {
    const extra = `${valid}  orphan:\n    type: end\n`
    const i = expectOne(await issuesOf(extra), 'warning', 'unreachable')
    expect(i.nodeId).toBe('orphan')
  })
})

describe('input branch checks', () => {
  const branch = (b: string) => mutate(valid, '    next: pick\n', `    next: pick\n    branches:\n      - ${b}\n`)

  it('a branch next pointing at a missing node', async () => {
    const i = expectOne(await issuesOf(branch('{ accept: [ありがとう], next: nowhere }')), 'error', 'branches[0].next: unknown node')
    expect(i.nodeId).toBe('bag')
  })

  it('a node reached only through a branch is reachable', async () => {
    const yaml = `${branch('{ accept: [ありがとう], next: extra }')}  extra:\n    type: end\n`
    expect(await issuesOf(yaml)).toEqual([])
  })

  it('a teach word only in a branch answer is an error (the review card comes from the node text)', async () => {
    const yaml = mutate(branch('{ accept: [ありがとう], next: done }'), 'tatoeba:12345\n', 'tatoeba:12345\n    teach: { words: [ありがとう] }\n')
    expectOne(await issuesOf(yaml), 'error', 'teach word not in text: "ありがとう"')
  })
})

describe('teach checks', () => {
  it('teach word not in the text', async () => {
    expectOne(await issuesOf(mutate(valid, 'words: [いらっしゃる]', 'words: [食べる]')), 'error', 'teach word not in text')
  })

  it('teach word only in accept answers is an error (the review card comes from the node text)', async () => {
    const yaml = mutate(valid, 'accept: [大丈夫です', 'teach: { words: [大丈夫] }\n    accept: [大丈夫です')
    expectOne(await issuesOf(yaml), 'error', 'teach word not in text: "大丈夫"')
  })

  it('unknown grammar id', async () => {
    expectOne(await issuesOf(mutate(valid, 'words: [いらっしゃる]', 'words: [いらっしゃる], grammar: [g-nope]')), 'error', 'unknown grammar')
  })

  it('known grammar id expands to a teach id', async () => {
    const { quest, issues } = await compileFixtureResult(mutate(valid, 'words: [いらっしゃる]', 'words: [いらっしゃる], grammar: [g-masen-ka]'))
    expect(issues).toEqual([])
    const greet = quest.nodes.greet
    expect(greet?.type === 'line' && greet.teachIds).toEqual(['word:いらっしゃる', 'grammar:g-masen-ka'])
  })
})

describe('tatoeba checks', () => {
  it('id not in the TSV', async () => {
    expectOne(await issuesOf(mutate(valid, 'tatoeba:12345', 'tatoeba:99999')), 'error', 'tatoeba id not found')
  })

  it('text differs from the TSV', async () => {
    expectOne(await issuesOf(mutate(valid, 'tatoeba:12345', 'tatoeba:12346')), 'error', 'tatoeba text mismatch')
  })

  it('compares after NFKC and trim', async () => {
    expect(await issuesOf(mutate(valid, 'text: 袋はご利用ですか？', 'text: "袋はご利用ですか? "'))).toEqual([])
  })
})

describe('token checks', () => {
  it('kanji with no reading', async () => {
    expectOne(await issuesOf(mutate(valid, 'note: 袋です。, en: Welcome.', 'note: 璢です。, en: Welcome.')), 'error', 'no reading')
  })

  it('content word missing from the dictionary', async () => {
    expectOne(await issuesOf(mutate(valid, 'note: 袋です。, en: Welcome.', 'note: 犬です。, en: Welcome.')), 'warning', 'not in dictionary')
  })

  it('a clock time merged by readings: needs no dictionary entry', async () => {
    const yaml = mutate(valid, 'note: 袋です。, en: Welcome.', 'note: 八時十分の袋です。, en: Welcome.')
    const issues = await issuesOf(mutate(yaml, 'review: unreviewed\n', 'review: unreviewed\nreadings: { 八時十分: はちじじゅっぷん }\n'))
    expect(issues.filter((i) => i.message.includes('八時十分'))).toEqual([])
  })

  it('proper nouns need no dictionary entry', async () => {
    expect(await issuesOf(mutate(valid, 'note: 袋です。, en: Welcome.', 'note: 佐藤です。, en: Welcome.'))).toEqual([])
  })
})

describe('profile checks', () => {
  it('accept in a line variant', async () => {
    const yaml = mutate(valid, '    teach: { words: [いらっしゃる] }', '    teach: { words: [いらっしゃる] }\n    variants:\n      - when: { player: male }\n        accept: [はい]')
    expectOne(await issuesOf(yaml), 'error', 'variant field')
  })

  it('options in an input variant', async () => {
    const yaml = mutate(valid, '    accept: [大丈夫です', '    variants:\n      - when: { partner: female }\n        options: [{ text: はい, next: pick }, { text: いいえ, next: pick }]\n    accept: [大丈夫です')
    expectOne(await issuesOf(yaml), 'error', 'variant field')
  })

  it('unknown lowercase character id', async () => {
    const i = expectOne(await issuesOf(mutate(valid, 'speaker: sato', 'speaker: suzuki')), 'error', 'unknown character')
    expect(i.message.startsWith('[f-m]')).toBe(true)
  })

  it('partner and literal labels are fine', async () => {
    expect(await issuesOf(mutate(valid, 'speaker: sato', 'speaker: partner'))).toEqual([])
  })

  it('prefixes per-profile issues with the profile', async () => {
    const { issues } = await compileFixtureResult(mutate(valid, 'start: greet', 'start: nope'), 'm-m')
    expect(issues[0]?.message.startsWith('[m-m] ')).toBe(true)
    expect(issues[0]?.questId).toBe('fixture-konbini')
  })
})

describe('checkDay', () => {
  const day = parseDayYaml(`
day: 1
title: 一日目
slots:
  - { quest: fixture-konbini, location: konbini, time: 朝 }
  - { quest: day1-missing, location: home, time: 昼 }
  - { review: true, location: home, time: 夜 }
`)
  it('flags unknown quest ids', () => {
    expectOne(checkDay(day, new Set(['fixture-konbini'])), 'error', 'unknown quest')
  })
  it('is clean when all quests exist', () => {
    expect(checkDay(day, new Set(['fixture-konbini', 'day1-missing']))).toEqual([])
  })
  it('warns about a station slot without an away place', () => {
    const d = (extra: string) => parseDayYaml(`day: 1\ntitle: x\nslots:\n  - { quest: q, location: station, time: 昼${extra} }\n`)
    expectOne(checkDay(d(''), new Set(['q'])), 'warning', 'station slot without away place')
    expect(checkDay(d(', away: zoo'), new Set(['q']), new Set(['zoo']))).toEqual([])
  })
  it('warns when the date does not match 2026-11-29 + day', () => {
    const d = (date: string) => parseDayYaml(`day: 3\ntitle: x\ndate: ${date}\nslots:\n  - { review: true, location: home, time: 夜 }\n`)
    expect(checkDay(d('2026-12-02'), new Set())).toEqual([])
    const [w] = checkDay(d('2026-12-03'), new Set())
    expect(w?.level).toBe('warning')
    expect(w?.message).toContain('2026-12-03')
    expect(w?.message).toContain('2026-12-02')
  })
})

describe('prototype keys are not node or character ids (M8)', () => {
  it('next: constructor is an unknown node', async () => {
    expectOne(await issuesOf(mutate(valid, 'next: gate\n        effects', 'next: constructor\n        effects')), 'error', 'unknown node "constructor"')
  })
  it('start: toString is an unknown node', async () => {
    const issues = await issuesOf(mutate(valid, 'start: greet', 'start: toString'))
    expect(issues.some((i) => i.level === 'error' && i.message.includes('start: unknown node "toString"'))).toBe(true)
  })
  it('speaker: constructor is an unknown character', async () => {
    expectOne(await issuesOf(mutate(valid, 'speaker: sato', 'speaker: constructor')), 'error', 'unknown character "constructor"')
  })
})
