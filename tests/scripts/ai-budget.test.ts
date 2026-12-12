import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { BudgetError, dropUnreported, isNonBilledRejection, ledgerSummary, budgetLimits, createBudget, ledgerPath as sharedLedgerPath, DEFAULT_LIMITS, MAX_OUTPUT_TOKENS, PRICE_PER_MTOK, priceFor, usageOf, type Limits } from '../../scripts/lib/ai-budget'
import { runChain } from '../../scripts/lib/ai-review'

let dir = ''
let ledgerPath = ''
let clock = new Date(2026, 10, 15, 12, 0, 0)
const now = () => clock
const make = (limits: Partial<Limits> = {}) => createBudget({ ledgerPath, limits: { ...DEFAULT_LIMITS, ...limits }, now })
const entries = () => (JSON.parse(readFileSync(ledgerPath, 'utf8')) as { entries: { model: string; usd: number; reported: boolean }[] }).entries

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'ai-budget-'))
  ledgerPath = join(dir, '.ai-usage.json')
  clock = new Date(2026, 10, 15, 12, 0, 0)
})
afterEach(() => rmSync(dir, { recursive: true, force: true }))

describe('ai-budget', () => {
  it('stops after the per-run cap and makes no further attempt', async () => {
    const b = make({ maxRequestsPerRun: 2 })
    let calls = 0
    const ask = async (model: string) => {
      b.begin(model, 100)
      calls++
      throw Object.assign(new Error('503'), { status: 503 })
    }
    await expect(runChain(['a', 'b', 'c'], ask, { sleep: async () => {} })).rejects.toThrow(/per-run request limit.*AI_MAX_REQUESTS_PER_RUN/)
    expect(calls).toBe(2)
    expect(entries()).toHaveLength(2)
  })

  it('enforces the daily cap across runs, and a new day resets it', () => {
    make({ maxRequestsPerDay: 2 }).begin('m', 10)
    make({ maxRequestsPerDay: 2 }).begin('m', 10)
    expect(() => make({ maxRequestsPerDay: 2 }).begin('m', 10)).toThrow(/daily request limit.*AI_MAX_REQUESTS_PER_DAY/)
    clock = new Date(2026, 10, 16, 12, 0, 0)
    expect(() => make({ maxRequestsPerDay: 2 }).begin('m', 10)).not.toThrow()
  })

  it('enforces the monthly USD cap and resets on a new month', () => {
    const limits = { maxUsdPerMonth: 0.1 }
    const b = make(limits)
    const id = b.begin('gemini-3.8-flash', 100) // worst case ~ $0.05
    b.settle(id, { inputTokens: 50, outputTokens: 5000 }) // reported: ~ $0.03
    make(limits).begin('gemini-3.8-flash', 100)
    expect(() => make(limits).begin('gemini-3.8-flash', 100)).toThrow(/monthly spending limit.*AI_MAX_USD_PER_MONTH/)
    clock = new Date(2026, 11, 15, 12, 0, 0)
    expect(() => make(limits).begin('gemini-3.8-flash', 100)).not.toThrow()
  })

  it('refuses an oversized prompt without writing the ledger', () => {
    expect(() => make({ maxPromptChars: 1000 }).begin('m', 1001)).toThrow(/AI_MAX_PROMPT_CHARS/)
    expect(() => readFileSync(ledgerPath)).toThrow()
  })

  it('falls back to defaults (with a warning) for invalid env values, never to unlimited', () => {
    const { limits, warnings } = budgetLimits({ AI_MAX_REQUESTS_PER_DAY: '-5', AI_MAX_USD_PER_MONTH: 'abc' }, { AI_MAX_REQUESTS_PER_RUN: '', AI_MAX_PROMPT_CHARS: 'Infinity' })
    expect(limits).toEqual(DEFAULT_LIMITS)
    expect(warnings).toHaveLength(4)
    const ok = budgetLimits({ AI_MAX_REQUESTS_PER_RUN: '3', AI_MAX_USD_PER_MONTH: '0.5' }, { AI_MAX_REQUESTS_PER_RUN: '5' })
    expect(ok.limits).toMatchObject({ maxRequestsPerRun: 5, maxUsdPerMonth: 0.5 })
    expect(ok.warnings).toEqual([])
    expect(budgetLimits({ AI_MAX_REQUESTS_PER_RUN: '2.5' }).limits.maxRequestsPerRun).toBe(DEFAULT_LIMITS.maxRequestsPerRun)
  })

  it('prices an unknown model at the highest input and output price in the table', () => {
    const maxIn = Math.max(...Object.values(PRICE_PER_MTOK).map((p) => p.input))
    const maxOut = Math.max(...Object.values(PRICE_PER_MTOK).map((p) => p.output))
    expect(priceFor('gemini-99-ultra')).toEqual({ input: maxIn, output: maxOut })
    expect(priceFor('constructor')).toEqual({ input: maxIn, output: maxOut })
    expect(priceFor('gemini-3.5-flash-lite')).toEqual(PRICE_PER_MTOK['gemini-3.5-flash-lite'])
  })

  it('writes the ledger even when the attempt throws, with an estimate', async () => {
    const b = make()
    await expect(
      (async () => {
        b.begin('gemini-3.8-flash', 2000)
        throw new Error('network down')
      })(),
    ).rejects.toThrow('network down')
    const [e] = entries()
    expect(e).toMatchObject({ model: 'gemini-3.8-flash', reported: false })
    expect(e!.usd).toBeGreaterThan(0)
    expect(b.summary()).toMatch(/1\/12 requests this run, 1\/40 today/)
  })

  it('reads usage from an Interactions response, else leaves the estimate', () => {
    expect(usageOf({ usage: { total_input_tokens: 10, total_output_tokens: 20, total_thought_tokens: 5 } })).toEqual({ inputTokens: 10, outputTokens: 25 })
    expect(usageOf({ output_text: 'x' })).toBeUndefined()
    const b = make()
    const id = b.begin('gemini-3.8-flash', 100)
    b.settle(id, undefined)
    expect(entries()[0]).toMatchObject({ reported: false })
    b.settle(id, { inputTokens: 1, outputTokens: 1 })
    expect(entries()[0]).toMatchObject({ reported: true })
    expect(MAX_OUTPUT_TOKENS).toBeGreaterThan(0)
  })

  it('refuses to run on a corrupt ledger instead of assuming zero spending', () => {
    writeFileSync(ledgerPath, '{nope')
    expect(() => make().begin('m', 10)).toThrow(BudgetError)
  })

  describe('rejected calls', () => {
    const fail = (status?: number, message = 'x') => Object.assign(new Error(message), status === undefined ? {} : { status })
    const last = () => entries()[0] as { usd: number; reported: boolean; rejected?: boolean; status?: number }

    it('classifies non-billed rejections', () => {
      for (const s of [400, 401, 403, 404, 429]) expect(isNonBilledRejection(fail(s))).toBe(true)
      for (const s of [500, 503, undefined]) expect(isNonBilledRejection(fail(s))).toBe(false)
    })
    it('429 and 404 settle to $0 and keep the entry', () => {
      for (const s of [429, 404]) {
        writeFileSync(ledgerPath, '{"version":1,"entries":[]}')
        const b = make()
        const id = b.begin('gemini-3.8-flash', 1000)
        expect(last().usd).toBeGreaterThan(0)
        b.fail(id, fail(s))
        expect(entries()).toHaveLength(1)
        expect(last()).toMatchObject({ usd: 0, rejected: true, status: s, reported: false })
      }
    })
    it('500 and timeouts keep the estimate', () => {
      const b = make()
      const a = b.begin('gemini-3.8-flash', 1000)
      const before = last().usd
      b.fail(a, fail(500))
      b.fail(a, fail(undefined, 'Request timed out'))
      expect(last()).toMatchObject({ usd: before, reported: false })
      expect(last().rejected).toBeUndefined()
    })
    it('a success keeps real usage', () => {
      const b = make()
      const id = b.begin('gemini-3.8-flash', 1000)
      b.settle(id, { inputTokens: 10, outputTokens: 10 })
      expect(last()).toMatchObject({ reported: true })
      expect(last().rejected).toBeUndefined()
    })
    it('keeps unreported entries dated on or after the guard fix', () => {
      const e = (id: string, at: string) => ({ id, at, model: 'm', inputTokens: 1, outputTokens: 1, reported: false, usd: 0.01 })
      writeFileSync(ledgerPath, JSON.stringify({ version: 1, entries: [e('old', '2026-11-30T23:59:00Z'), e('new', '2026-12-01T00:00:00Z')] }))
      const d = dropUnreported(ledgerPath, new Date('2026-12-02T00:00:00Z'))
      expect(d.count).toBe(1)
      expect((entries() as unknown as { id: string }[]).map((x) => x.id)).toEqual(['new'])
    })
    it('summarises and drops only old unreported entries', () => {
      const b = make()
      b.settle(b.begin('gemini-3.8-flash', 1000), { inputTokens: 10, outputTokens: 10 })
      b.fail(b.begin('gemini-3.8-flash', 1000), fail(429))
      b.begin('gemini-3.8-flash', 1000) // old unreported
      clock = new Date(clock.getTime() + 11 * 60_000)
      b.begin('gemini-3.8-flash', 1000) // fresh unreported
      const s = ledgerSummary(ledgerPath)
      expect([s.reported.count, s.rejected.count, s.unreported.count]).toEqual([1, 1, 2])
      expect(s.rejected.usd).toBe(0)
      const d = dropUnreported(ledgerPath, clock)
      expect(d.count).toBe(1)
      expect(d.usd).toBeGreaterThan(0)
      expect(ledgerSummary(ledgerPath).unreported.count).toBe(1)
      expect(ledgerSummary(ledgerPath).reported.count).toBe(1)
    })
  })
})

describe('shared ledger across worktrees', () => {
  const entry = (id: string, extra: Record<string, unknown> = {}) => ({ id, at: '2026-11-15T10:00:00Z', model: 'gemini-3.5-flash', inputTokens: 10, outputTokens: 5, reported: false, usd: 0.5, ...extra })
  const write = (path: string, es: unknown[]) => writeFileSync(path, JSON.stringify({ version: 1, entries: es }))
  const ids = (path: string) => (JSON.parse(readFileSync(path, 'utf8')) as { entries: { id: string }[] }).entries.map((e) => e.id).sort()
  const git = (cwd: string, ...args: string[]) => execFileSync('git', args, { cwd, stdio: 'ignore' })
  let main = ''
  let wt = ''

  beforeEach(() => {
    const root = realpathSync(mkdtempSync(join(tmpdir(), 'ai-wt-')))
    main = join(root, 'main')
    wt = join(root, 'wt')
    mkdirSync(main)
    git(main, 'init', '-q')
    git(main, '-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '--allow-empty', '-m', 'init')
    git(main, 'worktree', 'add', '-q', wt)
  })
  afterEach(() => rmSync(join(main, '..'), { recursive: true, force: true }))

  it('resolves the same path from the main checkout and a worktree', () => {
    expect(sharedLedgerPath(wt)).toBe(join(main, '.ai-usage.json'))
    expect(sharedLedgerPath(main)).toBe(join(main, '.ai-usage.json'))
  })

  it('falls back to cwd outside git', () => {
    const plain = mkdtempSync(join(tmpdir(), 'ai-nogit-'))
    try {
      expect(sharedLedgerPath(plain)).toBe(join(plain, '.ai-usage.json'))
    } finally {
      rmSync(plain, { recursive: true, force: true })
    }
  })

  it('merges a local ledger by id, once, and renames it', () => {
    write(join(main, '.ai-usage.json'), [entry('a'), entry('b')])
    write(join(wt, '.ai-usage.json'), [entry('b'), entry('c')])
    const p = sharedLedgerPath(wt)
    expect(ids(p)).toEqual(['a', 'b', 'c'])
    expect(existsSync(join(wt, '.ai-usage.json'))).toBe(false)
    expect(existsSync(join(wt, '.ai-usage.json.merged'))).toBe(true)
  })

  it('keeps the settled copy of a shared id', () => {
    write(join(main, '.ai-usage.json'), [entry('a')])
    write(join(wt, '.ai-usage.json'), [entry('a', { reported: true, usd: 0.1 })])
    const e = (JSON.parse(readFileSync(sharedLedgerPath(wt), 'utf8')) as { entries: { reported: boolean }[] }).entries
    expect(e).toHaveLength(1)
    expect(e[0]?.reported).toBe(true)
  })

  it('creates the shared ledger when only the local one exists, and a second call changes nothing', () => {
    write(join(wt, '.ai-usage.json'), [entry('x'), entry('y')])
    const p = sharedLedgerPath(wt)
    const first = readFileSync(p, 'utf8')
    expect(sharedLedgerPath(wt)).toBe(p)
    expect(readFileSync(p, 'utf8')).toBe(first)
    expect(ids(p)).toEqual(['x', 'y'])
  })

  it('does not merge the main checkout into itself', () => {
    write(join(main, '.ai-usage.json'), [entry('a')])
    sharedLedgerPath(main)
    expect(existsSync(join(main, '.ai-usage.json'))).toBe(true)
    expect(existsSync(join(main, '.ai-usage.json.merged'))).toBe(false)
  })

  it('throws on an unparseable local ledger and leaves it unrenamed', () => {
    writeFileSync(join(wt, '.ai-usage.json'), '{nope')
    expect(() => sharedLedgerPath(wt)).toThrow(BudgetError)
    expect(existsSync(join(wt, '.ai-usage.json'))).toBe(true)
    expect(existsSync(join(wt, '.ai-usage.json.merged'))).toBe(false)
  })

  it('throws on an unparseable shared ledger and leaves the local one unrenamed', () => {
    writeFileSync(join(main, '.ai-usage.json'), '{nope')
    write(join(wt, '.ai-usage.json'), [entry('a')])
    expect(() => sharedLedgerPath(wt)).toThrow(BudgetError)
    expect(existsSync(join(wt, '.ai-usage.json'))).toBe(true)
    expect(existsSync(join(wt, '.ai-usage.json.merged'))).toBe(false)
  })
})
