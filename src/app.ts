// The playable game: save + day flow, wiring the Phaser town (bus), the HTML dialogue, the review screen and the HUD.
import type { CompiledDay, CompiledGrammar, CompiledNews, CompiledQuest, QuestDict, RichText, Token } from './content/compiled'
import { loadCharacters, loadDay, loadGrammar, loadGrammarDict, loadNews, loadPlaces, loadQuest, loadVaultLinks } from './content/runtime'
import { buildVaultExport, vaultExportFileName } from './save/vaultExport'
import { profileParts, type CharactersSource, type Profile } from './content/schema'
import { QuestRunner, type RunnerEvent } from './engine/runner'
import { commitQuestResult, endDay, isNoWalk, nextSlot, slotPlace, startSandbox, type Slot, type StoryState } from './engine/story'
import { devClock } from './dev/clock'
import { bus } from './game/bus'
import { defaultSave, loadSave, StorageUnavailableError, writeSave, type SaveData, type Settings } from './save/storage'
import { srsItemFor, type ItemSource } from './srs/items'
import { Srs } from './srs/srs'
import { showBackdrop } from './ui/backdrop'
import { DialogueController } from './ui/dialogue'
import { dayLabel, Hud, type QuestLogEntry } from './ui/hud'
import { showNewGame, type ProfileChoice } from './ui/newGame'
import { NewsScreen } from './ui/newsScreen'
import { ReviewScreen } from './ui/review'

export type AppElements = { game: HTMLElement; ui: HTMLElement; hud: HTMLElement }
export type AppOptions = { mountGame?: (parent: HTMLElement) => void; /** Default: IndexedDB (tests inject failures). */ loadSave?: () => Promise<SaveData> }

/** An away quest running: where, when, and the day label it belongs to (a replay shows the replayed day). */
type AwayScene = { place: string; time: string; day: number; weekday?: string }

type QuestFile = { quest: CompiledQuest; dict: QuestDict }

const MEMORY_ONLY = 'このブラウザではセーブできません。このまま遊べますが、ページを閉じると進み具合は消えます。'
const LOAD_FAILED = 'クエストを読み込めませんでした。ページを再読み込みしてください。'

export class App {
  private save: SaveData = defaultSave()
  private clock = devClock(location.search, import.meta.env.DEV)
  private srs = new Srs()
  private day: CompiledDay | null = null
  private news: { news: CompiledNews; dict: QuestDict } | null = null
  private characters: CharactersSource | undefined
  private grammar: CompiledGrammar = {}
  private grammarDict: QuestDict = {}
  /** The running away scene, if any; its place follows backdrop switches. */
  private scene: AwayScene | null = null
  private statusTime?: string
  private places: Record<string, { name: string }> = {}
  private hud: Hud | undefined
  private review: ReviewScreen | undefined
  private busy = false
  /** A no-walk slot is next: its backdrop is up and the town ignores the keys until 続ける starts it. */
  private noWalk = false
  /** IndexedDB is unavailable: play on in memory, never write. */
  private memoryOnly = false
  private writes: Promise<void> = Promise.resolve()
  private exporting: Promise<'done' | 'empty'> | null = null
  private readonly quests = new Map<string, Promise<QuestFile>>()
  /** Union of `vaultKnown` over every quest loaded this session. */
  private readonly vaultKnown = new Set<string>()

  constructor(
    private readonly els: AppElements,
    private readonly opts: AppOptions = {},
  ) {}

  private get story(): StoryState {
    return this.save.story
  }

  private get settings(): Settings {
    return this.save.settings
  }

  async start(): Promise<void> {
    try {
      this.save = await (this.opts.loadSave ?? (() => loadSave(undefined, this.clock.saveKey)))()
    } catch (e) {
      if (!(e instanceof StorageUnavailableError)) throw e
      console.warn(e)
      this.memoryOnly = true
      this.save = defaultSave()
    }
    this.srs = Srs.fromJSON(this.save.srs, this.clock.now)
    ;[this.characters, this.grammar, this.grammarDict, this.places] = await Promise.all([loadCharacters(), loadGrammar(), loadGrammarDict(), loadPlaces()])
    this.hud = new Hud(this.els.hud, {
      settings: () => this.settings,
      dayLog: () => this.story.dayLog,
      questLog: () => this.questLog(),
      canOpen: () => !this.busy,
      onOpen: () => bus.emit('ui-open'),
      onClose: () => {
        bus.emit('ui-close')
        if (this.noWalk) bus.emit('ui-open')
        this.refocus()
      },
      onSettings: (patch) => {
        Object.assign(this.settings, patch)
        void this.persist()
      },
      onProfile: (c) => this.applyProfile(c),
      onNews: () =>
        void this.openNews().catch((e: unknown) => {
          console.error(e)
          this.hud?.notify(LOAD_FAILED, 'alert')
        }),
      onContinue: () =>
        void this.handleContinue().catch((e: unknown) => {
          console.error(e)
          this.hud?.notify(LOAD_FAILED, 'alert')
        }),
      onExport: () => this.exportForVault(),
      onReplay: (d) =>
        void this.replayDay(d).catch((e: unknown) => {
          console.error(e)
          this.hud?.notify(LOAD_FAILED, 'alert')
        }),
    })
    if (this.memoryOnly) this.hud.notify(MEMORY_ONLY, 'alert')
    bus.on('interact', this.onInteract)
    bus.on('town-ready', this.onTownReady)
    this.opts.mountGame?.(this.els.game)
    if (this.settings.profile === null) {
      await this.withUi(async () => {
        this.applyProfile(await showNewGame(this.els.ui))
        await this.writes
      })
    }
    await this.loadToday()
    this.refresh()
  }

  dispose(): void {
    bus.off('interact', this.onInteract)
    bus.off('town-ready', this.onTownReady)
    this.hud?.dispose()
    this.review?.dispose()
  }

  async handleInteract(location: string): Promise<void> {
    const profile = this.settings.profile
    if (this.busy || this.hud?.isOpen || !profile) return
    const slot = nextSlot(this.story, this.day, profile)
    if (!slot || isNoWalk(slot) || slot.location !== location) return
    await this.runSlot(slot, profile)
  }

  /** The 続ける button: starts the next slot when it is a no-walk one. */
  async handleContinue(): Promise<void> {
    const profile = this.settings.profile
    if (this.busy || this.hud?.isOpen || !profile) return
    const slot = nextSlot(this.story, this.day, profile)
    if (!slot || !isNoWalk(slot)) return
    await this.runSlot(slot, profile)
  }

  private async runSlot(slot: Slot, profile: Profile): Promise<void> {
    await this.withUi(async () => {
      if ('review' in slot) {
        // Each grade is saved at once: closing the tab mid-review must not lose the cards already graded.
        this.review = new ReviewScreen(this.els.ui, this.srs, { ...this.settings }, {
          todayIds: [...this.story.taughtToday],
          vaultKnown: this.vaultKnown,
          now: this.clock.now,
          onGrade: () => void this.persist(),
        })
        await this.review.open().finally(() => (this.review = undefined))
        this.save.story = endDay(this.story)
        await this.persist()
        await this.loadToday()
      } else {
        const away = 'away' in slot ? slot.away : undefined
        const working = await this.playQuest(slot.quest, this.story, profile, away ? { place: away, time: slot.time, day: this.story.day, weekday: this.day?.weekday } : undefined)
        this.save.story = commitQuestResult(this.story, working, slot.quest, false)
        await this.persist()
      }
    })
  }

  /** Loads the current day and its news; a missing or broken news file just means no news. */
  private async loadToday(): Promise<void> {
    this.day = await loadDay(this.story.day)
    this.news = await loadNews(this.story.day).catch((e: unknown) => {
      console.warn(e)
      return null
    })
  }

  /** The news screen: optional, never blocks a slot; picks become word cards like tapped words. */
  async openNews(): Promise<void> {
    const news = this.news
    if (!news || this.busy || this.hud?.isOpen || !this.settings.profile) return
    const key = String(this.story.day)
    const entry = ((this.save.news ??= {})[key] ??= { read: false, picks: [] })
    const dict = { ...this.grammarDict, ...news.dict }
    await this.withUi(async () => {
      const screen = new NewsScreen(this.els.ui, {
        news: news.news,
        dict,
        settings: { ...this.settings },
        srs: this.srs,
        vaultKnown: this.vaultKnown,
        picks: [...entry.picks],
        onPick: (base, sentence) => {
          if (!entry.picks.includes(base)) entry.picks.push(base)
          this.learn([`word:${base}`], { sentence, en: news.news.en, questId: news.news.id, dict, grammar: this.grammar })
          void this.persist()
        },
        onUnpick: (base) => {
          entry.picks = entry.picks.filter((b) => b !== base)
          // Drop the card only if this news made it and it was never reviewed or picked on another day.
          const id = `word:${base}`
          const card = this.srs.toJSON()[id]
          const pickedElsewhere = Object.entries(this.save.news ?? {}).some(([d, n]) => d !== key && n.picks.includes(base))
          if (card && card.example.questId === news.news.id && card.card.reps === 0 && !pickedElsewhere) this.srs.remove(id)
          void this.persist()
        },
        onClose: () => {},
      })
      await screen.open()
      entry.read = true
      await this.persist()
    })
  }

  /** Replays a finished day from its start snapshot; the story is untouched, SRS additions are kept. */
  async replayDay(day: number): Promise<void> {
    const profile = this.settings.profile
    if (this.busy || this.hud?.isOpen || !profile) return
    const entry = this.story.dayLog.find((e) => e.day === day)
    if (!entry) return
    await this.withUi(async () => {
      const compiled = await loadDay(day)
      const playable = (q: string) => !compiled || compiled.slots.some((s) => 'quest' in s && s.quest === q && s.profiles.includes(profile))
      let sandbox = startSandbox(this.story, day)
      for (const q of entry.quests) {
        if (q === '#review' || !playable(q)) continue
        const s = compiled?.slots.find((x) => 'quest' in x && x.quest === q)
        const away = s && 'away' in s && s.away ? { place: s.away, time: s.time, day, weekday: compiled?.weekday } : undefined
        const working = await this.playQuest(q, sandbox, profile, away)
        sandbox = commitQuestResult(sandbox, working, q, false)
      }
      await this.persist()
    })
  }

  // ── quests ───────────────────────────────────────────────────────────────────

  private quest(id: string, profile: Profile): Promise<QuestFile> {
    const key = `${id}/${profile}`
    let p = this.quests.get(key)
    if (!p) {
      p = loadQuest(id, profile)
      void p.then(({ quest }) => quest.vaultKnown?.forEach((b) => this.vaultKnown.add(b)), () => {})
      p.catch(() => this.quests.delete(key))
      this.quests.set(key, p)
    }
    return p
  }

  /** Plays one quest from its start; resolves with the runner's final (uncommitted) state. */
  private async playQuest(id: string, state: StoryState, profile: Profile, away?: AwayScene): Promise<StoryState> {
    if (away) {
      showBackdrop(this.els.ui, away.place)
      this.setStatus(away.time, away)
    }
    this.scene = away ?? null
    try {
      return await this.runQuest(id, state, profile)
    } finally {
      this.scene = null
      showBackdrop(this.els.ui, null)
    }
  }

  private async runQuest(id: string, state: StoryState, profile: Profile): Promise<StoryState> {
    const { quest, dict } = await this.quest(id, profile)
    const merged = { ...this.grammarDict, ...dict }
    const src = (sentence: RichText, en: string): ItemSource => ({ sentence, en, questId: quest.id, dict: merged, grammar: this.grammar })
    const runner = new QuestRunner(quest, state)
    // One controller per play: it captures the settings at construction.
    const ctl = new DialogueController(this.els.ui, {
      srs: this.srs,
      vaultKnown: this.vaultKnown,
      settings: { ...this.settings },
      dict: merged,
      grammar: this.grammar,
      onTeach: (e) => this.learn(e.ids, src(e.sentence, e.en)),
      onPractice: (e) => this.recordPractice(e),
      onBackdrop: (id) => this.switchBackdrop(id),
      onTapWord: (t: Token, sentence, en) => this.learn([`word:${t.base}`], src(sentence, en), t),
      speakerName: (s) => this.speakerName(s, profile),
    })
    await ctl.play(runner, quest.presentation)
    return runner.state
  }

  /** A line node switched the backdrop: show it and name the new place in the HUD. */
  private switchBackdrop(placeId: string): void {
    showBackdrop(this.els.ui, placeId)
    this.setStatus(this.scene?.time ?? this.statusTime, this.scene ? { ...this.scene, place: placeId } : undefined, placeId)
  }

  private speakerName(s: string, profile: Profile): string {
    const c = this.characters
    if (!c) return s
    if (Object.hasOwn(c.characters, s)) return c.characters[s]!.name
    return s === 'partner' ? c.partner[profileParts(profile).partner].name : s
  }

  private recordPractice(e: Extract<RunnerEvent, { type: 'practice' }>): void {
    const d = this.clock.now()
    const last = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    const practice = (this.save.practice ??= {})
    for (const id of e.ids) {
      const p = (practice[id] ??= { wrong: 0, hints: 0, last, questId: e.questId, sentence: e.sentence.raw, en: e.en })
      if (e.kind === 'wrong') p.wrong++
      else p.hints++
      Object.assign(p, { last, questId: e.questId, sentence: e.sentence.raw, en: e.en })
    }
    void this.persist()
  }

  private learn(ids: string[], src: ItemSource, token?: Token): void {
    let added = false
    for (const id of ids) {
      if (id.startsWith('word:') && this.vaultKnown.has(id.slice(5))) continue
      const item = srsItemFor(id, src, token)
      if (item && this.srs.add(item)) added = true
    }
    if (added) void this.persist()
  }

  private async questLog(): Promise<QuestLogEntry[]> {
    const profile = this.settings.profile
    if (!this.day || !profile) return []
    const done = this.story.completedToday
    return Promise.all(
      this.day.slots.flatMap((s) => {
        if ('review' in s) return [Promise.resolve({ title: 'おさらい', done: done.includes('#review') })]
        if (!s.profiles.includes(profile)) return []
        return [
          this.quest(s.quest, profile).then(
            ({ quest }) => ({ title: quest.title, done: done.includes(s.quest), review: quest.review }),
            () => ({ title: s.quest, done: done.includes(s.quest) }),
          ),
        ]
      }),
    )
  }

  // ── state, UI and focus ──────────────────────────────────────────────────────

  private applyProfile(c: ProfileChoice): void {
    this.settings.playerName = c.playerName
    this.settings.profile = c.profile
    void this.persist()
    if (this.hud) this.refresh()
  }

  /** Downloads what changed since the last export; the export mark moves only after a file was produced. */
  private async exportForVault(): Promise<'done' | 'empty'> {
    // A click while an export is running joins it instead of starting a second download.
    if (this.exporting) return this.exporting
    const run = this.exportOnce()
    this.exporting = run
    try {
      return await run
    } finally {
      this.exporting = null
    }
  }

  private async exportOnce(): Promise<'done' | 'empty'> {
    const built = buildVaultExport(this.save, await loadVaultLinks(), this.clock.now())
    if (!built) return 'empty'
    const url = URL.createObjectURL(new Blob([JSON.stringify(built.file, null, 2)], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = vaultExportFileName(built.file.exportedAt)
    document.body.append(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 0)
    this.save.vaultExport = built.next
    await this.persist()
    return 'done'
  }

  /** Writes are queued so a later save never lands before an earlier one. */
  private persist(): Promise<void> {
    this.save.srs = this.srs.toJSON()
    if (this.memoryOnly) return this.writes
    const data = this.save
    this.writes = this.writes.then(() => writeSave(data, this.clock.saveKey)).catch((e: unknown) => console.error('Save failed', e))
    return this.writes
  }

  private async withUi(fn: () => Promise<void>): Promise<void> {
    this.busy = true
    this.hud?.setContinue(false)
    bus.emit('ui-open')
    try {
      await fn()
    } finally {
      this.busy = false
      this.refresh()
      bus.emit('ui-close')
      if (this.noWalk) bus.emit('ui-open')
      this.refocus()
    }
  }

  private refresh(): void {
    const profile = this.settings.profile
    const slot = profile ? nextSlot(this.story, this.day, profile) : null
    const noWalk = !this.busy && slot !== null && this.day !== null && isNoWalk(slot)
    this.noWalk = noWalk
    this.hud?.setContinue(noWalk)
    if (noWalk && slot && this.day) {
      // the place of the next no-walk scene is already up, so the 続ける button starts a scene the player can see
      const place = slotPlace(this.day, slot)
      showBackdrop(this.els.ui, place ?? null)
      this.setStatus(slot.time, place ? { place, time: slot.time, day: this.story.day, weekday: this.day.weekday } : undefined)
    } else {
      if (!this.busy) showBackdrop(this.els.ui, null)
      this.setStatus(slot?.time)
    }
    this.hud?.setNews(this.news !== null && profile !== null, this.save.news?.[String(this.story.day)]?.read ?? false)
    bus.emit('markers', { active: slot && !this.busy && !noWalk ? slot.location : null })
    // a slot with `spawn` puts the player at that door once, when it becomes next
    if (slot && !this.busy && !noWalk && 'spawn' in slot && slot.spawn && 'quest' in slot) {
      const key = `${this.story.day}:${slot.quest}`
      if (this.spawnedFor !== key) {
        this.spawnedFor = key
        bus.emit('teleport', { location: slot.spawn })
      }
    }
  }

  /** HUD status line; `away` is the place id of a running away quest. */
  private setStatus(time?: string, away?: AwayScene, townPlace?: string): void {
    this.statusTime = time
    const status = away
      ? dayLabel(away.day, time, away.weekday, this.places[away.place]?.name ?? away.place)
      : this.day
        ? dayLabel(this.story.day, time, this.day.weekday, townPlace && (this.places[townPlace]?.name ?? townPlace))
        : 'つづく…'
    this.hud?.setStatus(this.clock.fixed ? `DEV ${this.clock.fixed.toLocaleDateString('sv')} ${status}` : status)
  }

  /** Give the keyboard back to the town: TownScene ignores keys while a button or input has focus. */
  private refocus(): void {
    const doc = this.els.ui.ownerDocument
    const ae = doc.activeElement
    if (ae instanceof HTMLElement && (this.els.ui.contains(ae) || this.els.hud.contains(ae))) ae.blur()
    this.els.game.querySelector('canvas')?.focus()
  }

  private readonly onInteract = ({ location }: { location: string }): void => {
    void this.handleInteract(location).catch((e: unknown) => {
      console.error(e)
      this.hud?.notify(LOAD_FAILED, 'alert')
    })
  }

  /** `day:quest` of the slot whose spawn was already sent. */
  private spawnedFor: string | null = null

  private readonly onTownReady = (): void => {
    this.spawnedFor = null // a fresh scene has not been placed yet
    if (this.busy || this.hud?.isOpen || this.noWalk) bus.emit('ui-open')
    this.refresh()
  }
}
