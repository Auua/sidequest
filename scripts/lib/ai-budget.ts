// Spending guard for `npm run ai-review`: a local usage ledger (.ai-usage.json) plus hard limits checked BEFORE every
// API attempt. No network. The Gemini key is never touched here. See docs/ai-gemini.md "Spending safety".
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, realpathSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

/**
 * USD per 1M tokens. ESTIMATES, deliberately high: verify at https://ai.google.dev/pricing and lower them if you like.
 * A model not listed is priced at the highest value in this table (see priceFor).
 */
export const PRICE_PER_MTOK: Record<string, { input: number; output: number }> = {
  'gemini-3.8-flash': { input: 1.0, output: 6.0 },
  'gemini-3.7-flash': { input: 1.0, output: 6.0 },
  'gemini-3.6-flash': { input: 1.0, output: 6.0 },
  'gemini-3.5-flash': { input: 1.0, output: 6.0 },
  'gemini-3.5-flash-lite': { input: 0.5, output: 3.0 },
}

/** Output cap sent in every request (generation_config.max_output_tokens). */
export const MAX_OUTPUT_TOKENS = 8192

export type Price = { input: number; output: number }

/** Unknown models cost the most expensive input and the most expensive output in the table. */
export function priceFor(model: string, table: Record<string, Price> = PRICE_PER_MTOK): Price {
  const hit = Object.hasOwn(table, model) ? table[model] : undefined
  if (hit) return hit
  const all = Object.values(table)
  return { input: Math.max(...all.map((p) => p.input)), output: Math.max(...all.map((p) => p.output)) }
}

export const costUsd = (model: string, inputTokens: number, outputTokens: number, table?: Record<string, Price>): number => {
  const p = priceFor(model, table)
  return (inputTokens * p.input + outputTokens * p.output) / 1_000_000
}

export type Limits = { maxRequestsPerRun: number; maxRequestsPerDay: number; maxUsdPerMonth: number; maxPromptChars: number }

export const DEFAULT_LIMITS: Limits = { maxRequestsPerRun: 12, maxRequestsPerDay: 40, maxUsdPerMonth: 2, maxPromptChars: 400_000 }

const ENV_NAMES = { maxRequestsPerRun: 'AI_MAX_REQUESTS_PER_RUN', maxRequestsPerDay: 'AI_MAX_REQUESTS_PER_DAY', maxUsdPerMonth: 'AI_MAX_USD_PER_MONTH', maxPromptChars: 'AI_MAX_PROMPT_CHARS' } as const

/** Reads the AI_MAX_* limits (process env wins over .env.local). A bad value falls back to the default with a warning, never to "unlimited". */
export function budgetLimits(file: Record<string, string>, env: Record<string, string | undefined> = {}): { limits: Limits; warnings: string[] } {
  const limits = { ...DEFAULT_LIMITS }
  const warnings: string[] = []
  for (const key of Object.keys(ENV_NAMES) as (keyof Limits)[]) {
    const name = ENV_NAMES[key]
    const raw = env[name] ?? file[name]
    if (raw === undefined) continue
    const n = raw.trim() === '' ? NaN : Number(raw)
    const ok = Number.isFinite(n) && n >= 0 && (key === 'maxUsdPerMonth' || Number.isInteger(n))
    if (ok) limits[key] = n
    else warnings.push(`${name}="${raw}" is not a non-negative ${key === 'maxUsdPerMonth' ? 'number' : 'whole number'}; using the default ${DEFAULT_LIMITS[key]}`)
  }
  return { limits, warnings }
}

/** Raised before a request would break a limit. The message says which limit and how to raise it. */
export class BudgetError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'BudgetError'
  }
}

export type LedgerEntry = {
  id: string
  at: string // ISO timestamp
  model: string
  inputTokens: number
  outputTokens: number
  /** true: counted from the response's usage; false: estimated (prompt chars / 2, and the output cap). */
  reported: boolean
  usd: number
  /** true: Gemini rejected the request with an HTTP 4xx status, which is not billed; usd is 0. */
  rejected?: boolean
  status?: number
}

type LedgerFile = { version: 1; entries: LedgerEntry[] }

/** Entries older than this are dropped when the ledger is written (the month check needs the current month only). */
const KEEP_DAYS = 70

const sameDay = (a: Date, b: Date): boolean => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
const sameMonth = (a: Date, b: Date): boolean => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth()

function readLedger(path: string): LedgerFile {
  if (!existsSync(path)) return { version: 1, entries: [] }
  let data: unknown
  try {
    data = JSON.parse(readFileSync(path, 'utf8'))
  } catch {
    throw new BudgetError(`${path} is not valid JSON, so past spending is unknown. Fix or delete it (deleting resets the counters), then run again.`)
  }
  const entries = (data as { entries?: unknown })?.entries
  if (!Array.isArray(entries)) throw new BudgetError(`${path} has no "entries" list. Fix or delete it, then run again.`)
  return { version: 1, entries: entries as LedgerEntry[] }
}

const LEDGER_NAME = '.ai-usage.json'

/** Rank of an entry's state, so a merge keeps the more settled copy of the same id (reported or rejected beats an estimate). */
const settled = (e: LedgerEntry): number => (e.reported || e.rejected ? 1 : 0)

function writeLedgerFile(path: string, entries: LedgerEntry[]): void {
  const tmp = `${path}.tmp`
  writeFileSync(tmp, JSON.stringify({ version: 1, entries }, null, 2) + '\n')
  renameSync(tmp, path)
}

/**
 * The one ledger all git worktrees share: `<main checkout root>/.ai-usage.json`, the parent of `git rev-parse --git-common-dir`.
 * Outside git it is `<cwd>/.ai-usage.json`. A local `<cwd>/.ai-usage.json` that is a different file is merged into it by entry
 * id (union, an id kept once) and renamed to `.ai-usage.json.merged`, so running this again changes nothing.
 * Not locked: two processes merging or writing at the same instant can lose one write (the guard's read-modify-write has always had that gap).
 */
export function ledgerPath(cwd: string = process.cwd()): string {
  let shared = join(cwd, LEDGER_NAME)
  try {
    const common = execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
    if (common) shared = join(dirname(common), LEDGER_NAME)
  } catch {
    if (existsSync(join(cwd, '.git'))) console.warn('ai-budget: git failed in a repository, so spending is tracked per directory (not shared across worktrees)')
    return shared
  }
  const local = join(cwd, LEDGER_NAME)
  if (!existsSync(local)) return shared
  if (existsSync(shared) && realpathSync(local) === realpathSync(shared)) return shared
  const byId = new Map<string, LedgerEntry>()
  for (const e of [...readLedger(shared).entries, ...readLedger(local).entries]) {
    const have = byId.get(e.id)
    if (!have || settled(e) > settled(have)) byId.set(e.id, e)
  }
  const merged = [...byId.values()].sort((a, b) => Date.parse(a.at) - Date.parse(b.at))
  writeLedgerFile(shared, merged)
  renameSync(local, `${local}.merged`)
  return shared
}

export type Usage = { inputTokens: number; outputTokens: number }

/** Token counts of an Interactions response (`usage.total_input_tokens`, `total_output_tokens` + `total_thought_tokens`), or undefined when absent. */
export function usageOf(res: unknown): Usage | undefined {
  const u = (res as { usage?: Record<string, unknown> } | null | undefined)?.usage
  if (!u || typeof u !== 'object') return undefined
  const num = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : undefined)
  const input = num(u.total_input_tokens)
  const out = num(u.total_output_tokens)
  if (input === undefined || out === undefined) return undefined
  return { inputTokens: input, outputTokens: out + (num(u.total_thought_tokens) ?? 0) }
}

const REJECTED_STATUSES = [400, 401, 403, 404, 429]

/** HTTP status of a Gemini rejection that is not billed (400, 401, 403, 404, 429), else undefined. Timeouts, network errors (no status) and 5xx are undefined: the request may have been processed. */
export function rejectionStatus(e: unknown): number | undefined {
  const s = (e as { status?: unknown } | null | undefined)?.status
  return typeof s === 'number' && REJECTED_STATUSES.includes(s) ? s : undefined
}

/** True when the error is a non-billed rejection (see rejectionStatus). */
export const isNonBilledRejection = (e: unknown): boolean => rejectionStatus(e) !== undefined

export type Budget = {
  /** Checks every limit, then writes an estimated entry to the ledger. Throws BudgetError (and sends nothing) if a limit would be exceeded. */
  begin(model: string, promptChars: number): string
  /** Replaces the estimate of an attempt with the reported usage. Without usage the (conservative) estimate stays. */
  settle(id: string, usage?: Usage): void
  /** Settles an attempt after a failed request: a non-billed rejection (see rejectionStatus) records $0, anything else keeps the estimate. */
  fail(id: string, error: unknown): void
  summary(): string
  readonly requestsThisRun: number
}

export function createBudget(opts: { ledgerPath: string; limits?: Limits; now?: () => Date; prices?: Record<string, Price> }): Budget {
  const limits = opts.limits ?? DEFAULT_LIMITS
  const now = opts.now ?? (() => new Date())
  let run = 0
  let seq = 0
  const runTag = `${now().getTime()}-${Math.random().toString(36).slice(2, 8)}`

  const save = (ledger: LedgerFile): void => {
    const cutoff = now().getTime() - KEEP_DAYS * 86_400_000
    const kept = ledger.entries.filter((e) => Date.parse(e.at) >= cutoff)
    writeLedgerFile(opts.ledgerPath, kept)
  }
  const stats = (ledger: LedgerFile) => {
    const t = now()
    let day = 0
    let usd = 0
    for (const e of ledger.entries) {
      const at = new Date(e.at)
      if (sameDay(at, t)) day++
      if (sameMonth(at, t)) usd += e.usd
    }
    return { day, usd }
  }

  return {
    begin(model, promptChars) {
      if (promptChars > limits.maxPromptChars) {
        throw new BudgetError(`prompt is ${promptChars} characters, over AI_MAX_PROMPT_CHARS=${limits.maxPromptChars}. Split the quest, or raise AI_MAX_PROMPT_CHARS in .env.local. No request was made.`)
      }
      if (run + 1 > limits.maxRequestsPerRun) {
        throw new BudgetError(`per-run request limit reached (${run}/${limits.maxRequestsPerRun}). Raise AI_MAX_REQUESTS_PER_RUN in .env.local to allow more. No request was made.`)
      }
      const ledger = readLedger(opts.ledgerPath)
      const s = stats(ledger)
      if (s.day + 1 > limits.maxRequestsPerDay) {
        throw new BudgetError(`daily request limit reached (${s.day}/${limits.maxRequestsPerDay} today). Wait until tomorrow, or raise AI_MAX_REQUESTS_PER_DAY in .env.local. No request was made.`)
      }
      const inputTokens = Math.ceil(promptChars / 2)
      const usd = costUsd(model, inputTokens, MAX_OUTPUT_TOKENS, opts.prices)
      if (s.usd + usd > limits.maxUsdPerMonth) {
        throw new BudgetError(`monthly spending limit would be exceeded (estimated $${s.usd.toFixed(4)} used this month, this request could cost up to $${usd.toFixed(4)}, limit $${limits.maxUsdPerMonth.toFixed(2)}). Raise AI_MAX_USD_PER_MONTH in .env.local to allow more. No request was made.`)
      }
      const id = `${runTag}-${++seq}`
      ledger.entries.push({ id, at: now().toISOString(), model, inputTokens, outputTokens: MAX_OUTPUT_TOKENS, reported: false, usd })
      save(ledger) // written BEFORE the request, so a crash or kill mid-request still counts
      run++
      return id
    },
    settle(id, usage) {
      if (!usage) return
      const ledger = readLedger(opts.ledgerPath)
      const e = ledger.entries.find((x) => x.id === id)
      if (!e) return
      e.inputTokens = usage.inputTokens
      e.outputTokens = usage.outputTokens
      e.reported = true
      e.usd = costUsd(e.model, usage.inputTokens, usage.outputTokens, opts.prices)
      save(ledger)
    },
    fail(id, error) {
      const status = rejectionStatus(error)
      if (status === undefined) return
      const ledger = readLedger(opts.ledgerPath)
      const e = ledger.entries.find((x) => x.id === id)
      if (!e) return
      e.rejected = true
      e.status = status
      e.usd = 0
      save(ledger)
    },
    summary() {
      let day = 0
      let usd = 0
      try {
        ;({ day, usd } = stats(readLedger(opts.ledgerPath)))
      } catch {
        return 'ai usage: ledger unreadable'
      }
      return `ai usage: ${run}/${limits.maxRequestsPerRun} requests this run, ${day}/${limits.maxRequestsPerDay} today, ~$${usd.toFixed(4)}/$${limits.maxUsdPerMonth.toFixed(2)} this month (estimated)`
    },
    get requestsThisRun() {
      return run
    },
  }
}

export type LedgerGroup = { count: number; usd: number }
export type LedgerSummary = { reported: LedgerGroup; rejected: LedgerGroup; unreported: LedgerGroup }

const groupOf = (entries: LedgerEntry[]): LedgerGroup => ({ count: entries.length, usd: entries.reduce((a, e) => a + e.usd, 0) })
const isRejected = (e: LedgerEntry): boolean => e.rejected === true

/** Counts and USD of reported, rejected (not billed) and unreported (estimate only) entries. No keys, no prompts. */
export function ledgerSummary(ledgerPath: string): LedgerSummary {
  const entries = readLedger(ledgerPath).entries
  return {
    reported: groupOf(entries.filter((e) => e.reported && !isRejected(e))),
    rejected: groupOf(entries.filter(isRejected)),
    unreported: groupOf(entries.filter((e) => !e.reported && !isRejected(e))),
  }
}

/** Entries from before this instant come from the older guard, which never settled rejections; newer unreported entries (timeouts, 5xx) may really have been billed. */
export const GUARD_FIX_AT = Date.parse('2026-12-01T00:00:00Z')

/** One-off cleanup: drops entries that are neither reported nor rejected, are older than `olderThanMs` and predate the guard fix (GUARD_FIX_AT). Returns what was dropped. */
export function dropUnreported(ledgerPath: string, now: Date = new Date(), olderThanMs = 10 * 60_000): LedgerGroup {
  const ledger = readLedger(ledgerPath)
  const drop = (e: LedgerEntry): boolean => !e.reported && !isRejected(e) && Date.parse(e.at) < GUARD_FIX_AT && now.getTime() - Date.parse(e.at) > olderThanMs
  const dropped = ledger.entries.filter(drop)
  if (dropped.length > 0) {
    writeLedgerFile(ledgerPath, ledger.entries.filter((e) => !drop(e)))
  }
  return groupOf(dropped)
}
