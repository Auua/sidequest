import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { BudgetError, budgetLimits, createBudget, DEFAULT_LIMITS, MAX_OUTPUT_TOKENS, PRICE_PER_MTOK, priceFor, usageOf, type Limits } from '../../scripts/lib/ai-budget'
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
})
