import { describe, expect, it } from 'vitest'
import {
  ALL_PROFILES,
  BODY_REGIONS,
  matchesWhen,
  parseCharactersYaml,
  parseDayYaml,
  parseGrammarYaml,
  parseQuestYaml,
  profileParts,
} from '../../src/content/schema'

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

  it('parses input branches', () => {
    const q = parseQuestYaml(konbini.replace('    next: pick\n', '    next: pick\n    branches:\n      - { accept: [お願いします], next: done }\n'))
    const bag = q.nodes.bag
    expect(bag?.type === 'input' && bag.branches).toEqual([{ accept: ['お願いします'], next: 'done' }])
  })

  it('rejects {player} in a branch accept, an empty branch accept and unknown branch keys', () => {
    const withBranch = (b: string) => konbini.replace('    next: pick\n', `    next: pick\n    branches:\n      - ${b}\n`)
    expect(() => parseQuestYaml(withBranch('{ accept: ["{player}です"], next: done }'))).toThrow(/{player}/)
    expect(() => parseQuestYaml(withBranch('{ accept: [], next: done }'))).toThrow()
    expect(() => parseQuestYaml(withBranch('{ accept: [はい], next: done, effects: {} }'))).toThrow()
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

  it('accepts an away slot at the station and rejects one elsewhere', () => {
    const day = (loc: string) => `day: 4\ntitle: x\nslots:\n  - { quest: a, location: ${loc}, time: 昼, away: aquarium }\n`
    const s = parseDayYaml(day('station')).slots[0]
    expect(s && 'away' in s && s.away).toBe('aquarium')
    expect(() => parseDayYaml(day('home'))).toThrow(/station or away/)
  })

  it('no-walk slots: location away needs an away place on a quest, a review may omit it', () => {
    const day = (...slots: string[]) => `day: 30\ntitle: x\nslots:\n${slots.map((x) => `  - { ${x} }`).join('\n')}\n`
    const ok = parseDayYaml(day('quest: a, location: away, time: 朝, away: jikka', 'review: true, location: away, time: 夜'))
    expect(ok.slots.map((s) => s.location)).toEqual(['away', 'away'])
    expect(() => parseDayYaml(day('quest: a, location: away, time: 朝'))).toThrow(/needs an away place/)
    expect(() => parseDayYaml(day('review: true, location: home, time: 夜, away: jikka'))).toThrow(/location: away/)
  })

  it('a slot if takes a flag with exactly one of equals / notEquals', () => {
    const day = (c: string) => `day: 30\ntitle: x\nslots:\n  - { quest: a, location: away, time: 朝, away: jikka, if: ${c} }\n`
    const s = parseDayYaml(day('{ flag: return_day, notEquals: 28 }')).slots[0]
    expect(s && 'if' in s && s.if).toEqual({ flag: 'return_day', notEquals: 28 })
    expect(() => parseDayYaml(day('{ flag: return_day }'))).toThrow(/exactly one/)
    expect(() => parseDayYaml(day('{ flag: f, equals: 1, notEquals: 2 }'))).toThrow(/exactly one/)
  })

  it('parses a backdrop on a line node', () => {
    const q = parseQuestYaml(`id: q\ntitle: t\nreview: unreviewed\nstart: a\nnodes:\n  a:\n    type: line\n    backdrop: aquarium\n    text: こんにちは。\n    source: authored\n    hints: { ja: a, note: b, en: c }\n    next: z\n  z: { type: end }\n`)
    const n = q.nodes.a
    expect(n && n.type === 'line' && n.backdrop).toBe('aquarium')
  })

  it('accepts a weekday and rejects an unknown one', () => {
    const day = (w: string) => `day: 2\ntitle: x\nweekday: ${w}\nslots:\n  - { review: true, location: home, time: 夜 }\n`
    expect(parseDayYaml(day('火曜日')).weekday).toBe('火曜日')
    expect(() => parseDayYaml(day('火曜'))).toThrow()
  })

  it('accepts an ISO date and rejects other forms', () => {
    const day = (d: string) => `day: 3\ntitle: x\ndate: ${d}\nslots:\n  - { review: true, location: home, time: 夜 }\n`
    expect(parseDayYaml(day('2026-12-03')).date).toBe('2026-12-03')
    expect(() => parseDayYaml(day('3 Dec'))).toThrow()
    expect(() => parseDayYaml(day('2026-02-30'))).toThrow()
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

const date = `
id: date-cafe
title: カフェで
review: unreviewed
profiles: [f-m]
start: hi
nodes:
  hi:
    type: line
    speaker: partner
    text: "{player}、待った？"
    source: authored
    hints: { ja: 長く待ちましたか？, note: 「待った？」は「待ちましたか」のカジュアル形。, en: "Did you wait long?" }
    variants:
      - when: { player: male }
        text: "{player}、待った？ごめんな。"
    next: knee
  knee:
    type: point
    speaker: doctor
    map: body-front
    text: どこが痛いですか？
    source: authored
    hints: { ja: 痛いところを教えてください。, note: 膝（ひざ）は脚の真ん中です。, en: "Where does it hurt?" }
    accept: [knee-r]
    next: done
  done: { type: end }
`

describe('profiles, variants and point nodes', () => {
  it('lists four player-partner profiles', () => {
    expect(ALL_PROFILES).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(profileParts('f-m')).toEqual({ player: 'female', partner: 'male' })
  })

  it('defaults profiles to all four', () => {
    expect(parseQuestYaml(konbini).profiles).toEqual(ALL_PROFILES)
  })

  it('parses profiles, variants and a point node', () => {
    const q = parseQuestYaml(date)
    expect(q.profiles).toEqual(['f-m'])
    const hi = q.nodes.hi
    expect(hi?.type === 'line' && hi.variants?.[0]?.when).toEqual({ player: 'male' })
    expect(q.nodes.knee?.type).toBe('point')
  })

  it('rejects an unknown body region', () => {
    expect(() => parseQuestYaml(date.replace('accept: [knee-r]', 'accept: [kneee]'))).toThrow(/accept/)
  })

  it('rejects {player} inside typed accept answers', () => {
    const bad = konbini.replace('accept: [大丈夫です', 'accept: ["{player}です"')
    expect(() => parseQuestYaml(bad)).toThrow(/\{player\}/)
  })

  it('rejects an empty variant condition', () => {
    expect(() => parseQuestYaml(date.replace('when: { player: male }', 'when: {}'))).toThrow()
  })

  it('matchesWhen checks player and partner', () => {
    expect(matchesWhen({ player: 'male' }, 'm-f')).toBe(true)
    expect(matchesWhen({ player: 'male' }, 'f-m')).toBe(false)
    expect(matchesWhen({ player: 'female', partner: 'female' }, 'f-f')).toBe(true)
  })

  it('has sided body regions for limbs', () => {
    expect(BODY_REGIONS).toContain('knee-r')
    expect(BODY_REGIONS).toContain('knee-l')
    expect(BODY_REGIONS).toContain('lower-back')
    expect(BODY_REGIONS).not.toContain('knee')
  })
})

describe('parseCharactersYaml', () => {
  it('parses characters with a gendered partner', () => {
    const c = parseCharactersYaml(`
characters:
  grandma: { name: おばあちゃん }
  tanaka: { name: 田中先輩, reading: たなかせんぱい }
partner:
  male: { name: ハルト }
  female: { name: ユイ }
`)
    expect(c.partner.male.name).toBe('ハルト')
    expect(c.characters.tanaka?.reading).toBe('たなかせんぱい')
  })

  it('rejects a character id named partner', () => {
    expect(() =>
      parseCharactersYaml(`characters:\n  partner: { name: x }\npartner:\n  male: { name: a }\n  female: { name: b }\n`),
    ).toThrow(/partner/)
  })
})
