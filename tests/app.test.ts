// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { readFileSync } from 'node:fs'
import { clear, keys, set } from 'idb-keyval'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '../src/app'
import type { CompiledDay } from '../src/content/compiled'
import { ALL_PROFILES, type Profile } from '../src/content/schema'
import { bus } from '../src/game/bus'
import { newStory, type StoryState } from '../src/engine/story'
import { defaultSave, loadSave, StorageUnavailableError, writeSave } from '../src/save/storage'
import { Srs } from '../src/srs/srs'
import { compileFixtureResult, fixtureCtx, FIXTURE_CHARACTERS } from './helpers/compile'

const questYaml = readFileSync('tests/fixtures/app/app-a.yaml', 'utf8')
let vaultKnown: string[] = []
const withGrammar = questYaml.replace('teach: { words: [いらっしゃる] }', 'teach: { words: [いらっしゃる], grammar: [g-masen-ka] }')
const day1: CompiledDay = {
  day: 1,
  title: '一日目',
  slots: [
    { quest: 'app-a', location: 'konbini', time: '朝', profiles: [...ALL_PROFILES] },
    { review: true, location: 'home', time: '夜' },
  ],
}

let dayData: CompiledDay = day1
let questText = withGrammar
const awayDay: CompiledDay = { ...day1, slots: [{ quest: 'app-a', location: 'station', time: '昼', away: 'aquarium', profiles: [...ALL_PROFILES] }, day1.slots[1]!] }

let newsData: unknown = null
const NEWS_TOKEN = { surface: '猫', reading: 'ねこ', base: '猫', pos: '名詞', posDetail: '', content: true, ruby: [{ text: '猫', rt: 'ねこ' }], gloss: 'cat' }
const newsFile = {
  news: { id: 'news-day1', day: 1, headline: { raw: '猫', tokens: [NEWS_TOKEN] }, sentences: [{ raw: '猫', tokens: [NEWS_TOKEN] }], en: 'A cat.', review: 'unreviewed' },
  dict: {},
}

let fetched: string[] = []
function stubFetch() {
  fetched = []
  vi.stubGlobal('fetch', async (input: string) => {
    const url = String(input)
    fetched.push(url)
    const json = (data: unknown) => new Response(JSON.stringify(data), { status: 200, headers: { 'content-type': 'application/json' } })
    if (url.endsWith('/content/days/day1.json')) return json(dayData)
    if (url.endsWith('/content/news/day1.json') && newsData) return json(newsData)
    if (url.endsWith('/content/places.json')) return json({ aquarium: { name: '水族館' }, zoo: { name: '市の動物園' } })
    if (url.endsWith('/content/characters.json')) return json(FIXTURE_CHARACTERS)
    if (url.endsWith('/content/grammar.json')) return json({})
    if (url.endsWith('/content/grammar-dict.json')) return json({})
    const m = /\/content\/quests\/app-a\/([fm]-[fm])\.json$/.exec(url)
    if (m) {
      const { quest, dict } = await compileFixtureResult(questText, m[1] as Profile)
      return json({ quest: { ...quest, vaultKnown }, dict })
    }
    return new Response('not found', { status: 404 })
  })
}

async function seed(story: Partial<StoryState> = {}) {
  const s = defaultSave()
  s.settings = { ...s.settings, profile: 'f-m', playerName: 'ハナ' }
  s.story = { ...newStory(), ...story }
  await writeSave(s)
}

function mount() {
  const els = { game: document.createElement('div'), ui: document.createElement('div'), hud: document.createElement('div') }
  document.body.append(els.game, els.hud, els.ui)
  return els
}

const click = (root: HTMLElement, text: string) => {
  const b = [...root.querySelectorAll('button')].find((x) => (x.textContent ?? '').includes(text))
  if (!b) throw new Error(`no button "${text}" in: ${root.textContent}`)
  b.click()
}
const waitText = (root: HTMLElement, text: string) => vi.waitFor(() => expect(root.textContent).toContain(text))

/** Plays app-a: greet line → choice (option index). */
async function playA(ui: HTMLElement, option = 0) {
  await waitText(ui, 'いらっしゃいませ')
  click(ui, 'つぎへ')
  await waitText(ui, 'ご利用')
  ;(ui.querySelectorAll<HTMLElement>('.options .option')[option] ?? null)?.click()
}

let apps: App[] = []
const make = (els = mount()) => {
  const app = new App(els)
  apps.push(app)
  return { app, els }
}

beforeAll(async () => {
  await fixtureCtx()
}, 60000)

beforeEach(async () => {
  vaultKnown = []
  newsData = null
  dayData = day1
  questText = withGrammar
  await clear()
  stubFetch()
})

afterEach(() => {
  for (const a of apps) a.dispose()
  apps = []
  document.body.replaceChildren()
  vi.unstubAllGlobals()
})

describe('App', () => {
  it('interacting with the next slot plays it and marks it done in the saved story', async () => {
    await seed()
    const markers: (string | null)[] = []
    const onMarkers = ({ active }: { active: string | null }) => markers.push(active)
    bus.on('markers', onMarkers)
    const events: string[] = []
    const onOpen = () => events.push('open')
    const onClose = () => events.push('close')
    bus.on('ui-open', onOpen)
    bus.on('ui-close', onClose)
    try {
      const { app, els } = make()
      await app.start()
      expect(markers.at(-1)).toBe('konbini')
      expect(els.hud.textContent).toContain('一日目・朝')
      const done = app.handleInteract('konbini')
      await playA(els.ui)
      await done
      const save = await loadSave()
      expect(save.story.completedToday).toEqual(['app-a'])
      expect(save.story.flags).toEqual({ said_no_bag: true })
      expect(save.srs['word:いらっしゃる']).toBeDefined()
      expect(events).toEqual(['open', 'close'])
      expect(markers.at(-1)).toBe('home')
      expect(els.hud.textContent).toContain('一日目・夜')
    } finally {
      bus.off('markers', onMarkers)
      bus.off('ui-open', onOpen)
      bus.off('ui-close', onClose)
    }
  })

  it('a word the vault marks known gets no card; the grammar taught alongside still does', async () => {
    vaultKnown = ['いらっしゃる']
    await seed()
    const { app, els } = make()
    await app.start()
    const done = app.handleInteract('konbini')
    await playA(els.ui)
    await done
    const srs = (await loadSave()).srs
    expect(srs['word:いらっしゃる']).toBeUndefined()
    expect(srs['grammar:g-masen-ka']).toBeDefined()
  })

  it('a wrong answer on a teaching input node is recorded in the save with the dev-clock date', async () => {
    const withInput = withGrammar.replace(
      '    next: pick\n  pick:',
      "    next: ask\n  ask:\n    type: input\n    speaker: sato\n    text: 袋はご利用ですか？\n    source: authored\n    hints: { ja: 袋ですか？, note: 袋です。, en: Do you need a bag? }\n    teach: { grammar: [g-masen-ka] }\n    accept: [大丈夫です]\n    next: pick\n  pick:",
    )
    const base = globalThis.fetch as unknown as (input: string) => Promise<Response>
    vi.stubGlobal('fetch', async (input: string) => {
      if (/\/content\/quests\/app-a\/([fm]-[fm])\.json$/.test(String(input))) {
        const profile = /([fm]-[fm])\.json$/.exec(String(input))![1] as Profile
        const { quest, dict } = await compileFixtureResult(withInput, profile)
        return new Response(JSON.stringify({ quest, dict }), { status: 200 })
      }
      return base(input)
    })
    history.replaceState(null, '', '/?now=2026-03-04')
    try {
      await seed()
      await writeSave(await loadSave(), 'sidequest-save-dev') // the dev clock uses its own save
      const { app, els } = make()
      await app.start()
      void app.handleInteract('konbini')
      await waitText(els.ui, 'いらっしゃいませ')
      click(els.ui, 'つぎへ')
      await vi.waitFor(() => expect(els.ui.querySelector('input.answer')).not.toBeNull())
      const input = els.ui.querySelector<HTMLInputElement>('input.answer')!
      input.value = 'ちがう'
      click(els.ui, 'こたえる')
      await vi.waitFor(async () => {
        const p = (await loadSave(undefined, 'sidequest-save-dev')).practice?.['grammar:g-masen-ka']
        expect(p).toMatchObject({ wrong: 1, hints: 0, last: '2026-03-04', questId: 'app-a', sentence: '袋はご利用ですか？' })
      })
    } finally {
      history.replaceState(null, '', '/')
    }
  })

  it('the same quest without vaultKnown does add the word card', async () => {
    await seed()
    const { app, els } = make()
    await app.start()
    const done = app.handleInteract('konbini')
    await playA(els.ui)
    await done
    const srs = (await loadSave()).srs
    expect(srs['word:いらっしゃる']).toBeDefined()
    expect(srs['grammar:g-masen-ka']).toBeDefined()
  })

  it('wrong location does nothing', async () => {
    await seed()
    const opened = vi.fn()
    bus.on('ui-open', opened)
    try {
      const { app, els } = make()
      await app.start()
      await app.handleInteract('office')
      await app.handleInteract('home') // the review slot is not next yet
      expect(opened).not.toHaveBeenCalled()
      expect(els.ui.textContent).toBe('')
      expect((await loadSave()).story.completedToday).toEqual([])
    } finally {
      bus.off('ui-open', opened)
    }
  })

  describe('away scenes', () => {
    const backdrop = () => document.querySelector<HTMLElement>('.backdrop')?.style.backgroundImage ?? null

    it('station starts the away quest with its backdrop, the place in the HUD, and removes it afterwards; home does nothing', async () => {
      dayData = awayDay
      questText = withGrammar.replace('type: line', 'type: line\n    backdrop: zoo')
      await seed()
      const { app, els } = make()
      await app.start()
      await app.handleInteract('home')
      expect(els.ui.textContent).toBe('')
      expect(backdrop()).toBeNull()
      const run = app.handleInteract('station')
      await waitText(els.ui, 'いらっしゃいませ')
      expect(backdrop()).toContain('backdrops/zoo.svg')
      expect(els.hud.textContent).toContain('昼 ・ 市の動物園')
      await playA(els.ui)
      await run
      expect(backdrop()).toBeNull()
      expect((await loadSave()).story.completedToday).toEqual(['app-a'])
    })

    it('an away slot shows its place before any line sets a backdrop', async () => {
      dayData = awayDay
      await seed()
      const { app, els } = make()
      await app.start()
      const run = app.handleInteract('station')
      await waitText(els.ui, 'いらっしゃいませ')
      expect(backdrop()).toContain('backdrops/aquarium.svg')
      await playA(els.ui)
      await run
    })

    it('a later line switching the backdrop also updates the place name in the HUD', async () => {
      dayData = awayDay
      questText = withGrammar
        .replace('next: pick', 'next: second')
        .replace('  pick:', '  second:\n    type: line\n    speaker: sato\n    backdrop: zoo\n    text: どうぶつえんです。\n    source: authored\n    hints: { ja: どうぶつえんです。, note: どうぶつえんです。, en: The zoo. }\n    next: pick\n  pick:')
      await seed()
      const { app, els } = make()
      await app.start()
      const run = app.handleInteract('station')
      await waitText(els.ui, 'いらっしゃいませ')
      expect(els.hud.textContent).toContain('昼 ・ 水族館')
      expect(backdrop()).toContain('backdrops/aquarium.svg')
      click(els.ui, 'つぎへ')
      await waitText(els.ui, 'どうぶつえん')
      expect(backdrop()).toContain('backdrops/zoo.svg')
      expect(els.hud.textContent).toContain('昼 ・ 市の動物園')
      expect(els.hud.textContent).not.toContain('水族館')
      click(els.ui, 'つぎへ')
      await waitText(els.ui, 'ご利用')
      ;(els.ui.querySelectorAll<HTMLElement>('.options .option')[0] ?? null)?.click()
      await run
    })

    describe('spawn slots', () => {
      const spawnDay: CompiledDay = {
        ...day1,
        slots: [
          { quest: 'app-a', location: 'konbini', time: '昼', profiles: [...ALL_PROFILES] },
          { quest: 'app-b', location: 'home', time: '夕方', profiles: [...ALL_PROFILES], spawn: 'station' },
          day1.slots[1]!,
        ],
      }
      it('sends teleport once, when the spawn slot becomes next', async () => {
        dayData = spawnDay
        await seed()
        const sent: string[] = []
        const onTeleport = ({ location }: { location: string }) => sent.push(location)
        bus.on('teleport', onTeleport)
        const { app, els } = make()
        try {
          await app.start()
          expect(sent).toEqual([])
          const run = app.handleInteract('konbini')
          await playA(els.ui)
          await run
          await vi.waitFor(() => expect(sent).toEqual(['station']))
          bus.emit('town-ready') // a rebuilt scene is placed again
          expect(sent).toEqual(['station', 'station'])
          bus.emit('markers', { active: null })
          expect(sent).toHaveLength(2)
        } finally {
          bus.off('teleport', onTeleport)
        }
      })
    })

    describe('no-walk slots', () => {
      const noWalkDay: CompiledDay = {
        ...day1,
        slots: [
          { quest: 'app-a', location: 'away', time: '昼', away: 'aquarium', profiles: [...ALL_PROFILES] },
          { review: true, location: 'away', time: '夜' },
        ],
      }
      const cont = (els: { hud: HTMLElement }) => [...els.hud.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent === '続ける')

      it('shows the backdrop and 続ける before starting, ignores doors, and starts from the button', async () => {
        dayData = noWalkDay
        await seed()
        const markers: (string | null)[] = []
        const onMarkers = ({ active }: { active: string | null }) => markers.push(active)
        bus.on('markers', onMarkers)
        const { app, els } = make()
        try {
          await app.start()
          expect(backdrop()).toContain('backdrops/aquarium.svg')
          expect(els.hud.textContent).toContain('昼 ・ 水族館')
          expect(cont(els)?.hidden).toBe(false)
          expect(markers.at(-1)).toBeNull()
          for (const door of ['away', 'home', 'station', 'konbini']) await app.handleInteract(door)
          expect(els.ui.querySelector('.dialogue, .options')).toBeNull()
          expect((await loadSave()).story.completedToday).toEqual([])
          cont(els)!.click()
          await playA(els.ui)
          // the next slot (review) is also no-walk: its backdrop stays (no earlier-slot gap) and 続ける comes back
          await vi.waitFor(() => expect(cont(els)?.hidden).toBe(false))
          expect(backdrop()).toContain('backdrops/aquarium.svg')
          expect(els.hud.textContent).toContain('夜 ・ 水族館')
          expect((await loadSave()).story.completedToday).toEqual(['app-a'])
        } finally {
          bus.off('markers', onMarkers)
        }
      })

      it('a town slot after a no-walk slot hides the backdrop and the button', async () => {
        dayData = { ...noWalkDay, slots: [noWalkDay.slots[0]!, { quest: 'app-b', location: 'home', time: '夕方', profiles: [...ALL_PROFILES] }, day1.slots[1]!] }
        await seed({ completedToday: [] })
        const markers: (string | null)[] = []
        const onMarkers = ({ active }: { active: string | null }) => markers.push(active)
        bus.on('markers', onMarkers)
        const { app, els } = make()
        try {
          await app.start()
          cont(els)!.click()
          await playA(els.ui)
          await vi.waitFor(() => expect(markers.at(-1)).toBe('home'))
          expect(backdrop()).toBeNull()
          expect(cont(els)?.hidden).toBe(true)
        } finally {
          bus.off('markers', onMarkers)
        }
      })

      it('a slot whose if fails is skipped, so the day can still end', async () => {
        dayData = { ...noWalkDay, slots: [{ ...(noWalkDay.slots[0] as object), if: { flag: 'return_day', notEquals: 28 } } as CompiledDay['slots'][number], noWalkDay.slots[1]!] }
        await seed({ flags: { return_day: 28 } })
        const { app, els } = make()
        await app.start()
        expect(els.hud.textContent).toContain('夜 ・ 水族館')
        cont(els)!.click()
        await waitText(els.ui, 'おやすみ')
      })
    })

    it('replaying a day with an away quest shows its backdrop and place name', async () => {
      dayData = awayDay
      await seed({
        day: 2,
        dayLog: [{ day: 1, quests: ['app-a', '#review'], startSnapshot: { flags: {}, relationships: {} } }],
        dayStart: { flags: {}, relationships: {} },
      })
      const { app, els } = make()
      await app.start()
      const done = app.replayDay(1)
      await waitText(els.ui, 'いらっしゃいませ')
      expect(backdrop()).toContain('backdrops/aquarium.svg')
      expect(els.hud.textContent).toContain('昼 ・ 水族館')
      await playA(els.ui)
      await done
      expect(backdrop()).toBeNull()
    })

    it('station does nothing when the next slot is not away', async () => {
      await seed()
      const { app, els } = make()
      await app.start()
      await app.handleInteract('station')
      expect(els.ui.textContent).toBe('')
      expect(backdrop()).toBeNull()
      expect((await loadSave()).story.completedToday).toEqual([])
    })
  })

  it('first start shows the new-game screen; "Anna" is rejected as a name; choosing ハナ + 女性 + 男性 saves profile f-m and the next quest loads quests/<id>/f-m.json', async () => {
    const { app, els } = make()
    const started = app.start()
    await waitText(els.ui, 'はじめまして')
    expect(els.ui.textContent).toContain('あなたは？')
    expect(els.ui.textContent).toContain('恋人は？')
    const name = els.ui.querySelector<HTMLInputElement>('input')!
    name.value = 'Anna'
    name.dispatchEvent(new Event('input', { bubbles: true }))
    const [playerF] = [...els.ui.querySelectorAll<HTMLButtonElement>('.ng-player button')].filter((b) => b.textContent === '女性')
    const [partnerM] = [...els.ui.querySelectorAll<HTMLButtonElement>('.ng-partner button')].filter((b) => b.textContent === '男性')
    playerF!.click()
    partnerM!.click()
    click(els.ui, 'はじめる')
    await new Promise((r) => setTimeout(r, 20))
    expect(els.ui.textContent).toContain('はじめまして') // still open
    expect((await loadSave()).settings.profile).toBeNull()
    name.value = 'ハナ'
    name.dispatchEvent(new Event('input', { bubbles: true }))
    click(els.ui, 'はじめる')
    await started
    expect(els.ui.textContent).not.toContain('はじめまして')
    const save = await loadSave()
    expect(save.settings.profile).toBe('f-m')
    expect(save.settings.playerName).toBe('ハナ')
    const done = app.handleInteract('konbini')
    await waitText(els.ui, 'いらっしゃいませ')
    expect(fetched.some((u) => u.endsWith('/content/quests/app-a/f-m.json'))).toBe(true)
    expect(els.ui.querySelector('.speaker')?.textContent).toBe('ハルト') // partner of a f-m player
    click(els.ui, 'つぎへ')
    await waitText(els.ui, 'ご利用')
    expect(els.ui.querySelector('.speaker')?.textContent).toBe('佐藤さん')
    els.ui.querySelector<HTMLElement>('.options .option')!.click()
    await done
  })

  it('reload mid-quest: progress is not committed, the quest restarts, and taught items stay in SRS', async () => {
    await seed()
    const first = make()
    await first.app.start()
    void first.app.handleInteract('konbini')
    await waitText(first.els.ui, 'いらっしゃいませ')
    click(first.els.ui, 'つぎへ')
    await waitText(first.els.ui, 'ご利用')
    await vi.waitFor(async () => expect((await loadSave()).srs['word:いらっしゃる']).toBeDefined())
    // Throw the first app away without finishing the quest.
    first.app.dispose()
    first.els.ui.remove()

    const second = make()
    await second.app.start()
    const save = await loadSave()
    expect(save.story.completedToday).toEqual([])
    const item = save.srs['word:いらっしゃる']!
    expect(item.label).toBe('いらっしゃる')
    expect(item.reading).toBe('いらっしゃる')
    expect(item.meaning.length).toBeGreaterThan(0)
    expect(item.example.questId).toBe('app-a')
    expect(item.example.text.raw).toBe('いらっしゃいませ。')
    expect(item.example.en).toBe('Welcome.')
    const done = second.app.handleInteract('konbini')
    await waitText(second.els.ui, 'いらっしゃいませ') // restarted from start
    expect(second.els.ui.textContent).not.toContain('ご利用')
    await playA(second.els.ui)
    await done
    expect((await loadSave()).story.completedToday).toEqual(['app-a'])
  })

  it('the bedtime review uses the dev clock: a card from an earlier dev day is due two days later', async () => {
    // Card created on a dev day far in the future, so it is not due by the real date.
    const srs = new Srs({}, () => new Date('2099-01-01T09:00:00'))
    srs.add({ id: 'word:水', kind: 'word', label: '水', meaning: 'water', example: { questId: 'app-a', text: { raw: '水', tokens: [] }, en: '' } })
    const s = defaultSave()
    s.settings = { ...s.settings, profile: 'f-m', playerName: 'ハナ' }
    s.story = { ...newStory(), completedToday: ['app-a'] }
    s.srs = srs.toJSON()
    history.replaceState(null, '', '/?now=2099-01-03')
    try {
      await writeSave(s, 'sidequest-save-dev') // the dev clock uses its own save
      const { app, els } = make()
      await app.start()
      void app.handleInteract('home')
      await waitText(els.ui, '1 / 1')
      expect(els.ui.textContent).not.toContain('おやすみなさい')
      click(els.ui, 'こたえを見る')
      await waitText(els.ui, 'water')
    } finally {
      history.replaceState(null, '', '/')
    }
  })

  it('a review grade is saved at once and survives a reload mid-review (I2)', async () => {
    const srs = new Srs()
    const text = { raw: '水', tokens: [] }
    for (const w of ['水', '火']) srs.add({ id: `word:${w}`, kind: 'word', label: w, meaning: w, example: { questId: 'app-a', text, en: '' } })
    const s = defaultSave()
    s.settings = { ...s.settings, profile: 'f-m', playerName: 'ハナ' }
    s.story = { ...newStory(), completedToday: ['app-a'] }
    s.srs = srs.toJSON()
    await writeSave(s)
    const first = make()
    await first.app.start()
    void first.app.handleInteract('home')
    await waitText(first.els.ui, '1 / 2')
    document.dispatchEvent(new KeyboardEvent('keydown', { key: ' ' }))
    document.dispatchEvent(new KeyboardEvent('keydown', { key: '3' }))
    await waitText(first.els.ui, '2 / 2')
    await vi.waitFor(async () => expect((await loadSave()).srs['word:水']?.card.reps).toBe(1))
    // Abandon the review (tab closed) before the second card.
    first.app.dispose()
    first.els.ui.remove()

    const second = make()
    await second.app.start()
    const save = await loadSave()
    expect(save.srs['word:水']?.card.reps).toBe(1)
    expect(save.srs['word:火']?.card.reps).toBe(0)
    expect(save.story.day).toBe(1) // the day did not end
  })

  it('a corrupt save is backed up and the new-game screen shows (I5)', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    await set('sidequest-save', { version: 1, story: 'broken' })
    const { app, els } = make()
    void app.start()
    await waitText(els.ui, 'はじめまして')
    expect((await keys()).map(String).some((k) => k.startsWith('sidequest-save-backup-'))).toBe(true)
    warn.mockRestore()
  })

  it('IndexedDB unavailable: plays in memory and shows a Japanese notice (I5)', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const els = mount()
    const app = new App(els, { loadSave: () => Promise.reject(new StorageUnavailableError(new Error('blocked'))) })
    apps.push(app)
    void app.start()
    await waitText(els.hud, 'セーブできません')
    expect(els.hud.querySelector('.hud-notice')?.getAttribute('role')).toBe('alert')
    warn.mockRestore()
  })

  it('a quest that fails to load shows a Japanese message (M6)', async () => {
    await seed()
    const err = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { app, els } = make()
    await app.start()
    vi.stubGlobal('fetch', async () => new Response('not found', { status: 404 }))
    bus.emit('interact', { location: 'konbini' })
    await waitText(els.hud, 'クエストを読み込めませんでした')
    err.mockRestore()
  })

  it('the HUD menu is a labelled modal dialog that takes focus (M11)', async () => {
    await seed()
    const { app, els } = make()
    await app.start()
    click(els.hud, 'メニュー')
    const panel = els.hud.querySelector('.quest-log') as HTMLElement
    expect(panel.getAttribute('aria-modal')).toBe('true')
    expect(panel.getAttribute('aria-label')).toBe('メニュー')
    expect(document.activeElement).toBe(panel)
  })

  it('review slot ends the day; with no day 2 the HUD shows つづく…', async () => {
    await seed({ completedToday: ['app-a'] })
    const { app, els } = make()
    await app.start()
    const done = app.handleInteract('home')
    await waitText(els.ui, 'おやすみなさい')
    click(els.ui, 'つぎへ')
    await done
    const save = await loadSave()
    expect(save.story.day).toBe(2)
    expect(save.story.dayLog.map((e) => e.day)).toEqual([1])
    expect(els.hud.textContent).toContain('つづく…')
    // The town stays walkable and nothing is interactable.
    await app.handleInteract('konbini')
    expect(els.ui.textContent).toBe('')
  })

  it('replayDay(1) plays in sandbox: saved flags are unchanged and SRS additions are kept', async () => {
    await seed({
      day: 2,
      flags: { met_partner: true },
      dayLog: [{ day: 1, quests: ['app-a', '#review'], startSnapshot: { flags: {}, relationships: {} } }],
      dayStart: { flags: { met_partner: true }, relationships: {} },
    })
    const { app, els } = make()
    await app.start()
    expect(els.hud.textContent).toContain('つづく…')
    const done = app.replayDay(1)
    await playA(els.ui, 0)
    await done
    const save = await loadSave()
    expect(save.story.flags).toEqual({ met_partner: true })
    expect(save.story.day).toBe(2)
    expect(save.story.dayLog).toHaveLength(1)
    expect(save.srs['word:いらっしゃる']).toBeDefined()
  })

  it('with no day or grammar content (only characters.json), start() does not crash and the HUD shows つづく…', async () => {
    vi.stubGlobal('fetch', async (input: string) =>
      String(input).endsWith('/content/characters.json') ? new Response(JSON.stringify(FIXTURE_CHARACTERS), { status: 200 }) : new Response('not found', { status: 404 }),
    )
    await seed()
    const { app, els } = make()
    await app.start()
    expect(els.hud.textContent).toContain('つづく…')
    await app.handleInteract('konbini')
    expect(els.ui.textContent).toBe('')
  })
})

describe('HUD', () => {
  it('Q opens the quest log with titles, ✓ and review badges; settings and 日記 replay', async () => {
    await seed({ completedToday: ['app-a'], dayLog: [{ day: 1, quests: ['app-a'], startSnapshot: { flags: {}, relationships: {} } }] })
    const { app, els } = make()
    await app.start()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'q', bubbles: true }))
    await waitText(els.hud, 'コンビニで')
    const log = els.hud.querySelector('.quest-log')!
    expect(log.textContent).toContain('✓')
    expect(log.textContent).toContain('AI確認済')
    expect(log.textContent).toContain('自動')
    expect(log.textContent).toContain('日記')
    click(els.hud, 'なし')
    await vi.waitFor(async () => expect((await loadSave()).settings.furigana).toBe('never'))
    click(els.hud, '読み上げ')
    await vi.waitFor(async () => expect((await loadSave()).settings.tts).toBe(true))
    const replay = vi.spyOn(app, 'replayDay').mockResolvedValue()
    click(els.hud, 'もう一度')
    expect(replay).toHaveBeenCalledWith(1)
    expect(els.hud.querySelector('.quest-log')).toBeNull()
  })

  it('two rapid export clicks download once', async () => {
    const s = defaultSave()
    s.settings = { ...s.settings, profile: 'f-m', playerName: 'ハナ' }
    s.practice = { 'word:水': { wrong: 1, hints: 0, last: '2026-11-30', questId: 'app-a', sentence: '水をください', en: 'Water please' } }
    await writeSave(s)
    const create = vi.fn(() => 'blob:x')
    const orig = { c: URL.createObjectURL, r: URL.revokeObjectURL }
    Object.assign(URL, { createObjectURL: create, revokeObjectURL: vi.fn() })
    const clicks = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    try {
      const { app, els } = make()
      await app.start()
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'q', bubbles: true }))
      await waitText(els.hud, '学習ノートに書き出す')
      click(els.hud, '学習ノートに書き出す')
      click(els.hud, '学習ノートに書き出す')
      await waitText(els.hud, '書き出しました')
      expect(clicks).toHaveBeenCalledTimes(1)
      expect(create).toHaveBeenCalledTimes(1)
    } finally {
      clicks.mockRestore()
      Object.assign(URL, { createObjectURL: orig.c, revokeObjectURL: orig.r })
    }
  })

  it('menu export downloads once, records the snapshot, and a second export is empty', async () => {
    const s = defaultSave()
    s.settings = { ...s.settings, profile: 'f-m', playerName: 'ハナ' }
    s.practice = { 'word:水': { wrong: 1, hints: 0, last: '2026-11-30', questId: 'app-a', sentence: '水をください', en: 'Water please' } }
    await writeSave(s)
    const create = vi.fn(() => 'blob:x')
    const revoke = vi.fn()
    const orig = { c: URL.createObjectURL, r: URL.revokeObjectURL }
    Object.assign(URL, { createObjectURL: create, revokeObjectURL: revoke })
    const clicks = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    try {
      const { app, els } = make()
      await app.start()
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'q', bubbles: true }))
      await waitText(els.hud, '学習ノートに書き出す')
      click(els.hud, '学習ノートに書き出す')
      await waitText(els.hud, '書き出しました')
      expect(clicks).toHaveBeenCalledTimes(1)
      expect(create).toHaveBeenCalledTimes(1)
      await vi.waitFor(async () => expect((await loadSave()).vaultExport?.practice).toEqual({ 'word:水': 1 }))
      click(els.hud, '学習ノートに書き出す')
      await waitText(els.hud, '書き出す新しい記録はありません')
      expect(clicks).toHaveBeenCalledTimes(1)
      expect(create).toHaveBeenCalledTimes(1)
    } finally {
      clicks.mockRestore()
      Object.assign(URL, { createObjectURL: orig.c, revokeObjectURL: orig.r })
    }
  })
})

describe('App news', () => {
  const newsBtn = (hud: HTMLElement) => hud.querySelector<HTMLButtonElement>('.hud-news')!
  it('no news file for the day: no button, no error', async () => {
    await seed()
    const { app, els } = make()
    await app.start()
    expect(newsBtn(els.hud).hidden).toBe(true)
  })
  it('shows the button unread, marks read on close, and a pick makes a word card (not for vault-known)', async () => {
    newsData = newsFile
    await seed()
    const { app, els } = make()
    await app.start()
    expect(newsBtn(els.hud).hidden).toBe(false)
    expect(newsBtn(els.hud).classList.contains('unread')).toBe(true)
    newsBtn(els.hud).click()
    await vi.waitFor(() => expect(els.ui.querySelector('.news-screen')).not.toBeNull())
    ;(els.ui.querySelector('.word') as HTMLElement).click()
    ;[...document.querySelectorAll<HTMLButtonElement>('.word-popup button')].find((b) => b.textContent === 'メモに追加')!.click()
    click(els.ui, 'とじる')
    await vi.waitFor(async () => expect((await loadSave()).news?.['1']).toEqual({ read: true, picks: ['猫'] }))
    const save = await loadSave()
    expect(save.srs['word:猫']?.example.questId).toBe('news-day1')
    expect(save.srs['word:猫']?.example.text.raw).toBe('猫')
    expect(newsBtn(els.hud).classList.contains('unread')).toBe(false)
    // slots still playable
    const done = app.handleInteract('konbini')
    await playA(els.ui)
    await done
    expect((await loadSave()).story.completedToday).toEqual(['app-a'])
  })
  it('a vault-known pick is noted but gets no card', async () => {
    newsData = newsFile
    vaultKnown = ['猫']
    await seed()
    const { app, els } = make()
    await app.start()
    // vaultKnown is learned from loaded quests: load one first by playing its quest log
    const done = app.handleInteract('konbini')
    await playA(els.ui)
    await done
    newsBtn(els.hud).click()
    await vi.waitFor(() => expect(els.ui.querySelector('.news-screen')).not.toBeNull())
    ;(els.ui.querySelector('.word') as HTMLElement).click()
    ;[...document.querySelectorAll<HTMLButtonElement>('.word-popup button')].find((b) => b.textContent === 'メモに追加')!.click()
    click(els.ui, 'とじる')
    await vi.waitFor(async () => expect((await loadSave()).news?.['1']?.picks).toEqual(['猫']))
    expect((await loadSave()).srs['word:猫']).toBeUndefined()
  })
  async function pickAndUnpick(els: ReturnType<typeof mount>, beforePick?: () => Promise<void>) {
    await beforePick?.()
    newsBtn(els.hud).click()
    await vi.waitFor(() => expect(els.ui.querySelector('.news-screen')).not.toBeNull())
    ;(els.ui.querySelector('.word') as HTMLElement).click()
    ;[...document.querySelectorAll<HTMLButtonElement>('.word-popup button')].find((b) => b.textContent === 'メモに追加')!.click()
    ;(els.ui.querySelector('.news-note button') as HTMLButtonElement).click()
    click(els.ui, 'とじる')
    await vi.waitFor(async () => expect((await loadSave()).news?.['1']?.read).toBe(true))
    return loadSave()
  }
  it('× on a fresh pick removes its untouched card', async () => {
    newsData = newsFile
    await seed()
    const { app, els } = make()
    await app.start()
    const save = await pickAndUnpick(els)
    expect(save.srs['word:猫']).toBeUndefined()
    expect(save.news?.['1']?.picks).toEqual([])
  })
  async function seedCard(questId: string, grade: boolean) {
    await seed()
    const cur = await loadSave()
    const srs = new Srs()
    srs.add({ id: 'word:猫', kind: 'word', label: '猫', meaning: 'cat', example: { questId, text: { raw: '猫', tokens: [] }, en: '' } })
    if (grade) srs.grade('word:猫', 3)
    cur.srs = srs.toJSON()
    await writeSave(cur)
  }
  it('× keeps a news card that was already reviewed (reps > 0)', async () => {
    newsData = newsFile
    await seedCard('news-day1', true)
    const { app, els } = make()
    await app.start()
    expect((await pickAndUnpick(els)).srs['word:猫']).toBeDefined()
  })
  it('× keeps a card that came from a quest before the pick', async () => {
    newsData = newsFile
    await seedCard('app-a', false)
    const { app, els } = make()
    await app.start()
    expect((await pickAndUnpick(els)).srs['word:猫']?.example.questId).toBe('app-a')
  })
  it('Escape closes the news screen', async () => {
    newsData = newsFile
    await seed()
    const { app, els } = make()
    await app.start()
    newsBtn(els.hud).click()
    await vi.waitFor(() => expect(els.ui.querySelector('.news-screen')).not.toBeNull())
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await vi.waitFor(() => expect(els.ui.querySelector('.news-screen')).toBeNull())
  })
})
