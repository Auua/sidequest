// @vitest-environment jsdom
// Full Day 1 end to end through App and the HTML dialogue layer (DOM clicks and typed answers), profile f-m:
// all 7 slots in order, the bedtime review, the day ending, つづく…, the 日記 replay and a reload mid-quest.
// Content: public/content/** from `npm run content` when it is there (the real dictionary); otherwise the real
// content/ YAML is compiled in memory by the same pipeline with the fixture dictionary.
import 'fake-indexeddb/auto'
import { existsSync, readFileSync } from 'node:fs'
import { clear } from 'idb-keyval'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '../src/app'
import { QuestRunner, type View } from '../src/engine/runner'
import { newStory, type StoryState } from '../src/engine/story'
import { defaultSave, loadSave, writeSave } from '../src/save/storage'
import type { CompiledQuest } from '../src/content/compiled'
import { buildContent } from '../scripts/lib/pipeline'
import { fixtureCtx } from './helpers/compile'

const DAY1 = ['day1-morning', 'day1-konbini', 'day1-office', 'day1-super', 'day1-cooking', 'day1-line']
const LOCATIONS = ['home', 'konbini', 'office', 'super', 'home', 'home', 'home'] // the 7th is the review slot

/** content path (e.g. "quests/day1-line/f-m.json") → JSON */
let files = new Map<string, unknown>()
let mode = ''

beforeAll(async () => {
  const pub = 'public/content'
  const day1Path = `${pub}/days/day1.json`
  const fromDisk = existsSync(day1Path) && DAY1.every((q) => (JSON.parse(readFileSync(day1Path, 'utf8')) as { slots: { quest?: string }[] }).slots.some((s) => s.quest === q))
  if (fromDisk) {
    mode = 'public/content'
    const read = (p: string) => (existsSync(`${pub}/${p}`) ? files.set(p, JSON.parse(readFileSync(`${pub}/${p}`, 'utf8'))) : undefined)
    for (const p of ['days/day1.json', 'characters.json', 'grammar.json', 'grammar-dict.json']) read(p)
    for (const q of DAY1) read(`quests/${q}/f-m.json`)
  } else {
    mode = 'in-memory build (fixture dictionary)'
    const build = await buildContent('content', async (grammarIds, characters) => ({ ...(await fixtureCtx()), grammarIds, characters }))
    for (const q of build.quests) for (const [p, r] of q.byProfile) files.set(`quests/${q.src.id}/${p}.json`, { quest: r.quest, dict: r.dict })
    for (const d of build.days) files.set(`days/day${d.day}.json`, d)
    files.set('characters.json', build.characters)
    files.set('grammar.json', build.grammar)
    files.set('grammar-dict.json', build.grammarDict)
  }
  console.log(`app.day1: content from ${mode}`)
}, 180000)

// Record the runner the dialogue is drawing, so the driver can see which node is on screen.
let current: QuestRunner | undefined
const origView = QuestRunner.prototype.view
QuestRunner.prototype.view = function (this: QuestRunner): View {
  current = this
  return origView.call(this)
}
afterAll(() => {
  QuestRunner.prototype.view = origView
})

function stubFetch() {
  vi.stubGlobal('fetch', async (input: string) => {
    const m = /\/content\/(.+)$/.exec(String(input))
    const data = m ? files.get(m[1]!) : undefined
    if (data === undefined) return new Response('not found', { status: 404 })
    return new Response(JSON.stringify(data), { status: 200, headers: { 'content-type': 'application/json' } })
  })
}

async function seed(story: Partial<StoryState> = {}) {
  const s = defaultSave()
  s.settings = { ...s.settings, profile: 'f-m', playerName: 'ハナ' }
  s.story = { ...newStory(), ...story }
  await writeSave(s)
}

let apps: App[] = []
function make() {
  const els = { game: document.createElement('div'), ui: document.createElement('div'), hud: document.createElement('div') }
  document.body.append(els.game, els.hud, els.ui)
  const app = new App(els)
  apps.push(app)
  return { app, els }
}

beforeEach(async () => {
  await clear()
  stubFetch()
  current = undefined
})

afterEach(() => {
  for (const a of apps) a.dispose()
  apps = []
  document.body.replaceChildren()
  vi.unstubAllGlobals()
})

/** Per node: option index (choice) or typed answer (input); an array is used one entry per visit. */
type Script = Record<string, number | string | (number | string)[]>

/** The runner keeps its quest private; the driver needs it to read accepted answers. */
const questOf = (r: QuestRunner): CompiledQuest => (r as unknown as { quest: CompiledQuest }).quest

const btn = (root: HTMLElement, sel: string, text?: string) => {
  const b = [...root.querySelectorAll<HTMLButtonElement>(sel)].find((x) => text === undefined || (x.textContent ?? '').includes(text))
  if (!b) throw new Error(`no ${sel} "${text ?? ''}" in: ${root.textContent?.slice(0, 300)}`)
  return b
}

/**
 * Plays the quest that is opening in `ui` through the DOM until its runner ends. Choices default to the first
 * option without an etiquette note, typed answers to accept[0]. Returns the node ids seen, in order.
 */
async function drive(ui: HTMLElement, script: Script = {}, prev?: QuestRunner): Promise<{ seen: string[]; runner: QuestRunner }> {
  await vi.waitFor(() => {
    expect(current).toBeDefined()
    expect(current).not.toBe(prev)
    expect(ui.querySelector('.dialogue-panel')).not.toBeNull()
  })
  const runner = current!
  const seen: string[] = []
  const visits = new Map<string, number>()
  const pick = (id: string) => {
    const s = script[id]
    if (!Array.isArray(s)) return s
    const i = visits.get(id) ?? 0
    visits.set(id, i + 1)
    return s[Math.min(i, s.length - 1)]
  }
  for (let guard = 0; guard < 400; guard++) {
    const v = runner.view()
    if (v.kind === 'end') {
      expect(ui.querySelector('.dialogue-panel')).toBeNull()
      return { seen, runner }
    }
    if (v.kind === 'feedback') {
      expect(ui.querySelector('.feedback')).not.toBeNull()
      btn(ui, 'button.next').click()
      continue
    }
    seen.push(v.nodeId)
    const s = pick(v.nodeId)
    if (v.kind === 'line') {
      btn(ui, 'button.next').click()
    } else if (v.kind === 'choice') {
      const node = questOf(runner).nodes[v.nodeId]
      if (node?.type !== 'choice') throw new Error(`${v.nodeId} is not a choice`)
      const i = typeof s === 'number' ? s : node.options.findIndex((o) => !o.etiquette)
      ui.querySelectorAll<HTMLButtonElement>('button.option')[i]!.click()
    } else if (v.kind === 'input') {
      const node = questOf(runner).nodes[v.nodeId]
      if (node?.type !== 'input') throw new Error(`${v.nodeId} is not an input`)
      const input = ui.querySelector<HTMLInputElement>('input.answer')!
      input.value = typeof s === 'string' ? s : node.accept[0]!.raw
      btn(ui, 'button.submit').click()
      expect(runner.view(), `${v.nodeId}: "${input.value}" was not accepted`).not.toMatchObject({ nodeId: v.nodeId })
    } else {
      throw new Error(`no driver for ${v.kind} (${v.nodeId})`)
    }
  }
  throw new Error('quest did not end')
}

/** The bedtime review: reveal and grade every due card 正解, then おやすみなさい → つぎへ. Returns the card count. */
async function review(ui: HTMLElement): Promise<number> {
  await vi.waitFor(() => expect(ui.querySelector('.review')).not.toBeNull())
  let graded = 0
  for (let guard = 0; guard < 2000; guard++) {
    if (ui.textContent?.includes('おやすみなさい')) {
      btn(ui, 'button.next', 'つぎへ').click()
      return graded
    }
    const reveal = [...ui.querySelectorAll<HTMLButtonElement>('button.next')].find((b) => b.textContent === 'こたえを見る')
    if (reveal) {
      reveal.click()
      continue
    }
    btn(ui, '.review-grades button', '正解').click()
    graded++
  }
  throw new Error('review did not end')
}

// Day 1 path: pudding at the konbini (default), too much soy sauce in the cooking quest, and in the LINE chat
// one 既読スルー mistake, then the date accepted.
const SCRIPT: Record<string, Script> = {
  'day1-cooking': { taste: 1 },
  'day1-line': { ask_home: [2, 0], day_q: 0, jealous: 0, weekend: '空いてるよ', plan: '行きたい！', sleepy: 'おやすみ' },
}

describe('Day 1 end to end (f-m)', () => {
  it('plays all 7 slots in order, grades the review, ends the day with つづく…, and the 日記 replay leaves the save unchanged', async () => {
    await seed()
    const { app, els } = make()
    await app.start()
    expect(els.hud.textContent).toContain('一日目・朝')

    const seenBy: Record<string, string[]> = {}
    let prev: QuestRunner | undefined
    for (const [i, id] of DAY1.entries()) {
      // A wrong location does nothing.
      await app.handleInteract(LOCATIONS[i] === 'office' ? 'super' : 'office')
      expect(els.ui.textContent).toBe('')
      const done = app.handleInteract(LOCATIONS[i]!)
      const { seen, runner } = await drive(els.ui, SCRIPT[id], prev)
      expect(questOf(runner).id).toBe(id)
      prev = runner
      seenBy[id] = seen
      await done
      expect((await loadSave()).story.completedToday).toEqual(DAY1.slice(0, i + 1))
    }
    expect(els.hud.textContent).toContain('一日目・夜')

    // The LINE quest is a phone chat and reacted to the earlier quests.
    const save = await loadSave()
    expect(save.story.flags).toMatchObject({ bought_pudding: true, nikujaga_salty: true, made_nikujaga: true, fixed_staging_bug: true, aquarium_date: true })
    expect(save.story.relationships.partner).toBeGreaterThanOrEqual(2)
    expect(seenBy['day1-line']).toEqual(expect.arrayContaining(['taste_salty', 'salty_tease', 'pudding_photo', 'pudding_react', 'plan', 'date_set']))
    expect(seenBy['day1-line']).not.toContain('taste_ok')
    expect(seenBy['day1-line']!.filter((n) => n === 'ask_home')).toHaveLength(2) // the 既読スルー loop
    expect(save.story.taughtToday.length).toBeGreaterThan(50)

    // Bedtime review: every card added today is due and gets graded.
    const done = app.handleInteract('home')
    const graded = await review(els.ui)
    await done
    expect(graded).toBeGreaterThan(50)
    const after = await loadSave()
    expect(after.story.day).toBe(2)
    expect(after.story.dayLog).toHaveLength(1)
    expect(after.story.dayLog[0]!.quests).toEqual(DAY1)
    expect(after.story.dayLog[0]!.startSnapshot).toEqual({ flags: {}, relationships: {} })
    expect(Object.values(after.srs).filter((c) => c.card.reps > 0).length).toBe(graded)
    expect(els.hud.textContent).toContain('つづく…')
    await app.handleInteract('home') // nothing left today
    expect(els.ui.textContent).toBe('')

    // 日記: replay day 1 from its start snapshot on a different path (no pudding, not salty, busy, declined).
    const replay = app.replayDay(1)
    const replaySeen: Record<string, string[]> = {}
    const REPLAY: Record<string, Script> = {
      'day1-konbini': { dessert: 1 },
      'day1-cooking': { taste: 0 },
      'day1-line': { weekend: 'ごめん、予定ある', plan_next: 'また今度ね' },
    }
    for (const id of DAY1) {
      const { seen, runner } = await drive(els.ui, REPLAY[id], prev)
      expect(questOf(runner).id).toBe(id)
      // The replay starts from the day's start snapshot, not from the current flags.
      if (id === 'day1-morning') expect(Object.keys(runner.state.flags).sort()).toEqual(['greeted_sato', 'took_out_rubbish'])
      prev = runner
      replaySeen[id] = seen
    }
    await replay
    expect(replaySeen['day1-line']).toEqual(expect.arrayContaining(['taste_ok', 'busy', 'plan_next', 'date_later']))
    expect(replaySeen['day1-line']).not.toContain('pudding_photo')
    const final = await loadSave()
    expect(final.story).toEqual(after.story)
    expect(els.hud.textContent).toContain('つづく…')
  }, 120000)

  it('a reload in the middle of the LINE quest restarts it and commits nothing to the story', async () => {
    const before: Partial<StoryState> = { completedToday: DAY1.slice(0, 5), flags: { bought_pudding: true, made_nikujaga: true }, relationships: { tanaka: 2 } }
    await seed(before)
    const first = make()
    await first.app.start()
    void first.app.handleInteract('home')
    await vi.waitFor(() => expect(first.els.ui.querySelector('.phone')).not.toBeNull())
    expect(first.els.ui.textContent).toContain('おじぎをするクマのスタンプ')
    btn(first.els.ui, 'button.next').click() // stamp_in
    btn(first.els.ui, 'button.option', 'うん、').click() // ask_home
    btn(first.els.ui, 'button.option', 'ミス').click() // day_q: partner +1 in the runner
    expect(current!.view()).toMatchObject({ nodeId: 'bug_comfort' })
    expect(current!.state.relationships.partner).toBe(1)
    // Reload: throw the first app away mid-quest.
    first.app.dispose()
    first.els.ui.remove()

    const second = make()
    await second.app.start()
    const save = await loadSave()
    expect(save.story.completedToday).toEqual(DAY1.slice(0, 5))
    expect(save.story.flags).toEqual(before.flags)
    expect(save.story.relationships).toEqual(before.relationships)
    const done = second.app.handleInteract('home')
    const { seen } = await drive(second.els.ui, { weekend: '空いてる', plan: 'いいね' }, current)
    await done
    expect(seen[0]).toBe('stamp_in') // restarted from the start
    expect(seen).toContain('pudding_photo')
    const end = await loadSave()
    expect(end.story.completedToday).toEqual(DAY1)
    expect(end.story.relationships).toMatchObject({ tanaka: 2, partner: 3 })
  }, 60000)
})
