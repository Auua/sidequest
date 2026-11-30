// Pure parts of `npm run ai-review` (no network, no fs): env parsing, request assembly, findings → markdown.

import { BudgetError, MAX_OUTPUT_TOKENS } from './ai-budget'

export type Finding = { node: string; problem: string; fix: string }

/**
 * Tried in order when GEMINI_MODEL is not set. Full Flash models first; the lite model is a weaker reviewer and only
 * answers when the others are overloaded (503). See docs/ai-gemini.md.
 */
export const DEFAULT_MODELS = ['gemini-3.8-flash', 'gemini-3.5-flash', 'gemini-3.7-flash', 'gemini-3.6-flash', 'gemini-3.5-flash-lite'] as const

/** Minimal .env parser: KEY=value lines, `#` comments, optional surrounding quotes. */
export function parseEnv(text: string): Record<string, string> {
  const out: Record<string, string> = {}
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim()
    if (!line || line.startsWith('#')) continue
    const m = /^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/.exec(line)
    if (!m) continue
    let v = m[2]!.trim()
    const q = v[0]
    if ((q === '"' || q === "'") && v.endsWith(q) && v.length >= 2) v = v.slice(1, -1)
    else v = v.replace(/\s+#.*$/, '')
    out[m[1]!] = v
  }
  return out
}

export type ReviewConfig = { apiKey: string; /** Models to try in order. */ models: string[] }

/** Reads GEMINI_API_KEY / GEMINI_MODEL, letting the process environment win over the file. GEMINI_MODEL pins one model. */
export function reviewConfig(file: Record<string, string>, env: Record<string, string | undefined> = {}): ReviewConfig {
  const apiKey = env.GEMINI_API_KEY || file.GEMINI_API_KEY || ''
  if (!apiKey) throw new Error('GEMINI_API_KEY is not set (put it in .env.local; see docs/ai-gemini.md)')
  const pinned = env.GEMINI_MODEL || file.GEMINI_MODEL
  return { apiKey, models: pinned ? [pinned] : [...DEFAULT_MODELS] }
}

export const isLiteModel = (model: string): boolean => /lite/i.test(model)

export const FINDINGS_SCHEMA = {
  type: 'array',
  items: {
    type: 'object',
    properties: { node: { type: 'string' }, problem: { type: 'string' }, fix: { type: 'string' } },
    required: ['node', 'problem', 'fix'],
  },
} as const

/** Body of `POST /v1beta/interactions` (SDK: `ai.interactions.create`). generateContent returns 404 for current models. */
export type ReviewRequest = {
  model: string
  input: string
  system_instruction: string
  response_format: { type: 'text'; mime_type: 'application/json'; schema: Record<string, unknown> }
  /** Caps a single answer (spending guard). */
  generation_config: { max_output_tokens: number }
}

export function buildRequest(model: string, reviewingMd: string, questMd: string): ReviewRequest {
  return {
    model,
    input: `${questMd.trim()}\n\nReview the quest above as instructed. Answer with the JSON array only.`,
    system_instruction: reviewingMd,
    response_format: { type: 'text', mime_type: 'application/json', schema: FINDINGS_SCHEMA as unknown as Record<string, unknown> },
    generation_config: { max_output_tokens: MAX_OUTPUT_TOKENS },
  }
}

/** The reply text of an interaction: the SDK's `output_text`, else the REST shape steps[model_output].content[text]. */
export function interactionText(res: unknown): string {
  const r = res as { output_text?: unknown; steps?: unknown; outputs?: unknown }
  if (typeof r?.output_text === 'string' && r.output_text !== '') return r.output_text
  const blocks = (list: unknown): string[] =>
    Array.isArray(list) ? list.flatMap((c) => ((c as { type?: string; text?: unknown })?.type === 'text' && typeof (c as { text?: unknown }).text === 'string' ? [(c as { text: string }).text] : [])) : []
  const steps = Array.isArray(r?.steps) ? (r.steps as { type?: string; content?: unknown }[]) : []
  const fromSteps = steps.filter((st) => st?.type === 'model_output').flatMap((st) => blocks(st.content))
  if (fromSteps.length > 0) return fromSteps.at(-1)!
  const fromOutputs = blocks(r?.outputs)
  if (fromOutputs.length > 0) return fromOutputs.join('')
  throw new Error('the interaction has no text output')
}

export type Attempt = { model: string; error: string }
export type ChainResult = { model: string; text: string; failed: Attempt[] }

/** A request that ran past its timeout (SDK APIConnectionTimeoutError / AbortError): the model is stuck, move on. */
export function isTimeout(e: unknown): boolean {
  const err = e as { name?: unknown; message?: unknown }
  return /timeout|timed out|abort/i.test(`${String(err?.name ?? '')} ${String(err?.message ?? '')}`)
}

const statusOf = (e: unknown): number | undefined => {
  const s = (e as { status?: unknown })?.status
  return typeof s === 'number' ? s : undefined
}

/**
 * Asks each model in turn. A retryable error (503, 429, network) gets `triesPerModel` tries with a backoff, then the
 * next model; 404 (model gone) or a timeout moves on at once; an auth error (401/403) or bad request stops the chain.
 */
export async function runChain(
  models: string[],
  ask: (model: string) => Promise<string>,
  opts: { triesPerModel?: number; backoffMs?: number; sleep?: (ms: number) => Promise<void>; log?: (msg: string) => void } = {},
): Promise<ChainResult> {
  const tries = opts.triesPerModel ?? 2
  const backoff = opts.backoffMs ?? 5000
  const sleep = opts.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)))
  const log = opts.log ?? (() => {})
  const failed: Attempt[] = []
  for (const model of models) {
    for (let attempt = 1; attempt <= tries; attempt++) {
      try {
        log(`asking ${model} (try ${attempt}/${tries})…`)
        return { model, text: await ask(model), failed }
      } catch (e) {
        if (e instanceof BudgetError) throw e // a spending limit stops the whole chain
        const msg = describeError(e)
        log(msg)
        const status = statusOf(e)
        if (status === 401 || status === 403 || (status !== undefined && status !== 404 && !isRetryable(e))) {
          failed.push({ model, error: msg })
          throw Object.assign(new Error(msg), { failed })
        }
        if (status === 404 || (status === undefined && isTimeout(e)) || attempt === tries) {
          failed.push({ model, error: msg })
          break
        }
        await sleep(backoff * attempt)
      }
    }
  }
  throw Object.assign(new Error(`no model answered (${failed.map((f) => f.model).join(', ')})`), { failed })
}

/** Parses the model's reply; tolerates a ```json fence. Throws on anything that isn't a findings array. */
export function parseFindings(text: string): Finding[] {
  const body = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')
  const data: unknown = JSON.parse(body)
  if (!Array.isArray(data)) throw new Error('expected a JSON array of findings')
  return data.map((f, i) => {
    const o = f as Record<string, unknown>
    if (typeof o !== 'object' || o === null || typeof o.node !== 'string' || typeof o.problem !== 'string' || typeof o.fix !== 'string') {
      throw new Error(`finding ${i} is not {node, problem, fix}`)
    }
    return { node: o.node, problem: o.problem, fix: o.fix }
  })
}

const cell = (s: string): string => s.replace(/\|/g, '\\|').replace(/\r?\n/g, '<br>')

/** One run's section: `## Gemini run <date> (<model>)` with a numbered findings table. */
export function runSection(model: string, date: string, findings: Finding[], failed: Attempt[] = []): string {
  const lines = [`## Gemini run ${date} (${model})`, '']
  if (failed.length > 0) lines.push(`Answered by ${model} after: ${failed.map((f) => `${f.model} (${f.error})`).join('; ')}.`, '')
  if (isLiteModel(model)) lines.push(`> **Lite model.** ${model} is a weaker reviewer than the full Flash models; an empty or short findings list is weaker evidence. Re-run when a full model is available.`, '')
  if (findings.length === 0) lines.push('(no findings)')
  else {
    lines.push('| # | node | problem | suggested fix |', '| --- | --- | --- | --- |')
    findings.forEach((f, i) => lines.push(`| ${i + 1} | ${cell(f.node)} | ${cell(f.problem)} | ${cell(f.fix)} |`))
  }
  return lines.join('\n') + '\n'
}

const DECISIONS = '## Decisions'

/**
 * The new content of content/reviews/<id>.md. A first run creates the file; later runs insert their section just
 * before `## Decisions`, so earlier runs and every decision already written are kept.
 */
export function updateReviewFile(existing: string | undefined, questId: string, model: string, date: string, findings: Finding[], failed: Attempt[] = []): string {
  const run = runSection(model, date, findings, failed)
  const stub = `${DECISIONS}\n\n(to be filled in by the author)\n`
  if (existing === undefined || existing.trim() === '') {
    return [
      `# AI cross-check: ${questId}`,
      '',
      `prompt: content/REVIEWING.md · input: review/${questId}.md · one section per Gemini run (newest last)`,
      '',
      'Findings are suggestions only; each one is decided under **Decisions** below (refer to them as <run date> #n).',
      '',
      run,
      stub,
    ].join('\n')
  }
  const at = existing.search(/^## Decisions\s*$/m)
  if (at < 0) return `${existing.trimEnd()}\n\n${run}\n${stub}`
  return `${existing.slice(0, at).trimEnd()}\n\n${run}\n${existing.slice(at)}`
}

/** Removes API keys from text we echo: `key=…` / `api_key=…` parameters and Google `AIza…` keys. */
export function redactKeys(text: string): string {
  return text.replace(/\b((?:api[_-]?)?key=)[^&\s"']+/gi, '$1[redacted]').replace(/AIza[0-9A-Za-z_-]{8,}/g, '[redacted]')
}

/** A short, key-free explanation of an SDK / network error. */
export function describeError(e: unknown): string {
  const err = e as { status?: number; message?: string; code?: string; cause?: { code?: string } }
  const status = typeof err?.status === 'number' ? err.status : undefined
  const msg = redactKeys(String(err?.message ?? e))
  if (status === 429 || /RESOURCE_EXHAUSTED|quota/i.test(msg)) return 'Gemini quota or rate limit reached (429). Wait, or check the limits in AI Studio.'
  if (status === 401 || status === 403 || /API key/i.test(msg)) return `Gemini rejected the API key (${status ?? 'auth'}). Check GEMINI_API_KEY in .env.local.`
  if (status === 404) return 'model not available to this key (404).'
  if (status === undefined && isTimeout(e)) return 'request timed out.'
  if (status !== undefined && status >= 500) return `Gemini server error (${status}). Try again later.`
  const code = err?.code ?? err?.cause?.code
  if (code || /fetch failed|ENOTFOUND|ECONNREFUSED|ETIMEDOUT|network/i.test(msg)) return `Network error reaching Gemini${code ? ` (${code})` : ''}. Check your connection.`
  return `Gemini request failed${status ? ` (${status})` : ''}: ${msg.slice(0, 300)}`
}

/** Errors worth one more try (rate limit / server / network), not bad keys or bad requests. */
export function isRetryable(e: unknown): boolean {
  const status = (e as { status?: number })?.status
  if (typeof status === 'number') return status === 429 || status >= 500
  return true
}
