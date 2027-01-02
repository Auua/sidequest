// npm run ai-review <questId>: Gemini cross-check of review/<id>.md with content/REVIEWING.md as the system prompt.
// Adds a dated run section to content/reviews/<id>.md, keeping earlier runs and the Decisions section. The API key comes from .env.local (or the environment) and is never printed.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { GoogleGenAI } from '@google/genai'
import { isQuestId } from './lib/quest-id'
import { budgetLimits, createBudget, ledgerPath, usageOf } from './lib/ai-budget'
import { buildRequest, interactionText, isLiteModel, parseEnv, parseFindings, reviewConfig, runChain, updateReviewFile } from './lib/ai-review'

/** Per request; a stuck model times out and the chain moves on. Override with GEMINI_TIMEOUT_MS. */
const TIMEOUT_MS = Number(process.env.GEMINI_TIMEOUT_MS) || 240_000

function fail(msg: string): never {
  console.error(`ai-review: ${msg}`)
  process.exit(1)
}

const questId = process.argv[2]
if (!isQuestId(questId)) fail('usage: npm run ai-review <questId>  (lowercase letters, digits and single dashes, e.g. day1-konbini)')
const questMdPath = join('review', `${questId}.md`)
if (!existsSync(questMdPath)) fail(`${questMdPath} not found; run npm run export-review ${questId} first`)

let config
try {
  config = reviewConfig(existsSync('.env.local') ? parseEnv(readFileSync('.env.local', 'utf8')) : {}, process.env)
} catch (e) {
  fail((e as Error).message)
}

const reviewingMd = readFileSync(join('content', 'REVIEWING.md'), 'utf8')
const questMd = readFileSync(questMdPath, 'utf8')
// Interactions API (POST /v1beta/interactions): generateContent now returns 404 for current models on this key.
const ai = new GoogleGenAI({ apiKey: config.apiKey })

// Spending guard: limits are checked before every attempt (retries and failures count); see docs/ai-gemini.md.
const envFile = existsSync('.env.local') ? parseEnv(readFileSync('.env.local', 'utf8')) : {}
const { limits, warnings } = budgetLimits(envFile, process.env)
for (const w of warnings) console.warn(`ai-review: ${w}`)
let budget: ReturnType<typeof createBudget>
try {
  budget = createBudget({ ledgerPath: ledgerPath(), limits })
} catch (e) {
  fail((e as Error).message)
}
process.on('exit', () => console.log(budget.summary()))

let result
try {
  result = await runChain(
    config.models,
    async (model) => {
      const req = buildRequest(model, reviewingMd, questMd)
      const id = budget.begin(model, req.input.length + req.system_instruction.length + JSON.stringify(req.response_format).length)
      // If create() throws: a 4xx rejection is not billed and is settled to $0; a timeout, network error or 5xx keeps the estimate from begin().
      let res
      try {
        res = await ai.interactions.create(req, { timeout_ms: TIMEOUT_MS })
      } catch (e) {
        budget.fail(id, e)
        throw e
      }
      budget.settle(id, usageOf(res))
      return interactionText(res)
    },
    { log: (m) => console.log(m.startsWith('asking') ? m : `ai-review: ${m}`) },
  )
} catch (e) {
  fail((e as Error).message)
}
const text = result.text
if (isLiteModel(result.model)) console.log(`note: answered by the lite model ${result.model} (a weaker reviewer)`)

let findings
try {
  findings = parseFindings(text)
} catch (e) {
  fail(`could not parse the model's reply as findings: ${(e as Error).message}`)
}

mkdirSync(join('content', 'reviews'), { recursive: true })
const out = join('content', 'reviews', `${questId}.md`)
const existing = existsSync(out) ? readFileSync(out, 'utf8') : undefined
writeFileSync(out, updateReviewFile(existing, questId, result.model, new Date().toISOString().slice(0, 10), findings, result.failed))
console.log(`wrote ${out} (${findings.length} finding(s))`)
