# Adding free Gemini (stage 2 notes)

Gemini fits into sidequest in two places. Both are optional, and the game never depends on either.

| Use | Where it runs | Key lives in | When |
|---|---|---|---|
| **A. Content cross-checker**: a second model reviews quest Japanese for naturalness, politeness level and etiquette accuracy | Node script `scripts/ai-review.ts`, run while writing | `.env.local` (gitignored) | Can come early: it plugs into the content workflow from Task 13 on |
| **B. In-game AI**: free chat with townspeople, plus a second opinion on typed answers not in the accept list | Browser, behind a `LanguageModel` interface | Settings screen → IndexedDB (stays on this machine) | Stage 2, after the "One day" slice works |

Gemini is a different model family from Claude, which makes it a good **cross-checker** for content Claude drafted: the two have different blind spots.

## 1. Get a free key
1. Go to **Google AI Studio** (aistudio.google.com), sign in, and open **Get API key** to create a key. The free tier needs no credit card.
2. Put it in `.env.local` at the repo root, which is already gitignored:
   ```
   GEMINI_API_KEY=...
   # GEMINI_MODEL=gemini-3.8-flash   # optional: pins one model and turns off the fallback chain
   ```
   Without `GEMINI_MODEL`, `npm run ai-review` tries a chain of models (see "Endpoint and model chain" below).
3. Check the rate-limit page in AI Studio for your project. Free limits are **per project**, change often, and are small for Flash models (from tens to a few hundred requests per day). Pro-class models may have no free quota at all.

## Endpoint and model chain (state as of 2026-11-29)
- **Use the Interactions API**, not `generateContent`. On this key, `models/<id>:generateContent` on v1beta returns **404 for every current model**. For `gemini-2.5-flash` the body says the model "is no longer available to new users", tells you to use `gemini-3.8-flash`, and recommends the Interactions API. `gemini-3.8-flash` and `gemini-flash-latest` return an empty 404.
- REST: `POST https://generativelanguage.googleapis.com/v1beta/interactions` with header `x-goog-api-key`. The body is `{ "model", "input", "system_instruction", "response_format": { "type": "text", "mime_type": "application/json", "schema": {…} } }`. The reply text is in `steps[type=model_output].content[type=text].text`.
- SDK (`@google/genai` 3.6): `ai.interactions.create({ model, input, system_instruction, response_format })`. The SDK adds `output_text` with the last model output.
- **Fallback chain** in `scripts/lib/ai-review.ts` (`DEFAULT_MODELS`): `gemini-3.8-flash` → `gemini-3.5-flash` → `gemini-3.7-flash` → `gemini-3.6-flash` → `gemini-3.5-flash-lite`. The lite model is a concrete id, not the `-latest` alias, so a run always names the model that answered.
  - A 503 (high demand), 429 or network error gets 2 tries per model with a short backoff, then the chain moves on.
  - A 404 moves on at once.
  - 401/403 (bad key) or 400 stops the chain.
- **Recorded in the run:** the run section in `content/reviews/<id>.md` names the model that answered and the models that failed before it.
- **Lite models:** an answer from a lite model is marked as coming from a **weaker reviewer**. An empty findings list from a lite model is weak evidence, so re-run when a full Flash model is back.
- **503s:** on 2026-11-29 the full models (`gemini-3.8-flash`, `gemini-3.5-flash`, `gemini-flash-latest`, `gemini-4-hydrogen`, `gemma-4-31b-it`) often answered 503 "currently experiencing high demand". The lite models answered quickly: `gemini-3.5-flash-lite` and `gemini-flash-lite-latest` in about 2 s, `gemini-3.1-flash-lite` in about 15 s.

## Spending safety
Nobody, including a buggy loop in our own script, should be able to run up a bill on your key. Two layers:

**Local limits (built in, `scripts/lib/ai-budget.ts`).** Every API attempt, including retries and failures, is written to `.ai-usage.json` (gitignored) *before* the request goes out, with the model, token counts and an estimated cost. Token counts come from the response's `usage` (`total_input_tokens`, `total_output_tokens` + `total_thought_tokens`); when a response has none (or the call failed) the entry keeps a conservative estimate: prompt characters / 2 input tokens and the full 8192-token output cap. A request Gemini rejects with HTTP 400, 401, 403, 404 or 429 is not billed, so its entry is settled to $0 (`rejected: true`); a timeout, network error or 5xx keeps the estimate, because the request may have been processed. `npm run ai-usage` prints the ledger split into reported, rejected and unreported entries, and `npm run ai-usage -- --drop-unreported` removes unreported entries dated before 2026-12-01 and older than 10 minutes (a one-off cleanup of estimates left by older versions; newer unreported entries, such as timeouts and 5xx, may have been billed and are kept). A limit that would be exceeded stops the script before any request, with a message naming the limit. Set overrides in `.env.local`; an invalid or negative value is ignored with a warning (the default applies, never "unlimited").

| Env var | Default | Meaning |
|---|---|---|
| `AI_MAX_REQUESTS_PER_RUN` | 12 | attempts in one `npm run ai-review` |
| `AI_MAX_REQUESTS_PER_DAY` | 40 | attempts per local calendar day |
| `AI_MAX_USD_PER_MONTH` | 2.00 | estimated spend per calendar month (the next request's worst case is included) |
| `AI_MAX_PROMPT_CHARS` | 400000 | larger prompts are refused |

Each answer is capped with `generation_config.max_output_tokens = 8192`. Prices live in `PRICE_PER_MTOK` and are **estimates (deliberately high placeholders): verify them at https://ai.google.dev/pricing**. An unlisted model is priced at the table's highest values. A one-line usage summary prints at the end of each run. The ledger is one file for all git worktrees: `<main checkout root>/.ai-usage.json` (found through `git rev-parse --git-common-dir`). The first run in a worktree that still has its own `.ai-usage.json` merges it into the shared one by entry id (an id is counted once) and renames it to `.ai-usage.json.merged`. There is no file lock: two runs writing at the same instant can lose one entry. The ledger is local to this machine: it cannot see use of the key elsewhere, and deleting the file resets it. The limits are a guard against our own mistakes, not against a leaked key, so do the console steps below too.

**What you must do yourself in Google's consoles** (the script cannot):
1. **Keep the AI Studio project on the free tier with no billing account** if you can. Then it cannot be charged; the worst case is hitting the free quota.
2. If billing is enabled, open Google Cloud Console, APIs & Services, Generative Language API, Quotas, and **set a per-day request quota cap**. That is the only hard cap. Budget alerts only send notifications and **do not stop spending**.
3. **Restrict the API key** (Cloud Console, Credentials) to the Generative Language API only.
4. **Rotate the key** (create a new one, delete the old) if it was ever exposed, for example pasted into a chat, log or commit.

## 2. Install the SDK
```bash
npm install @google/genai
```

## 3. Shape of the code
```ts
// src/ai/model.ts: the interface the game uses (it never sees Gemini directly)
export interface LanguageModel {
  readonly name: string
  generate(req: { system: string; prompt: string; json?: boolean }): Promise<string>
}

// src/ai/gemini.ts (Interactions API; generateContent returns 404 for current models)
import { GoogleGenAI } from '@google/genai'
export function geminiModel(apiKey: string, model = 'gemini-3.8-flash'): LanguageModel {
  const ai = new GoogleGenAI({ apiKey })
  return {
    name: `gemini:${model}`,
    async generate({ system, prompt, json }) {
      const res = await ai.interactions.create({
        model,
        input: prompt,
        system_instruction: system,
        ...(json ? { response_format: { type: 'text', mime_type: 'application/json' } } : {}),
      })
      return res.output_text ?? ''
    },
  }
}
```
An `ollamaModel()` adapter (local, fully free and private, e.g. a Qwen model) implements the same interface, so the two can be swapped in settings.

**Cross-checker (use A):** `scripts/ai-review.ts <questId>` (Interactions API, model chain above) reads `review/<id>.md` (from `npm run export-review`) and the prompt in `content/REVIEWING.md`. It asks for JSON `[{node, problem, fix}]` and adds a dated run section to `content/reviews/<id>.md` (earlier runs and the Decisions section are kept). You or Claude then decide which fixes to apply. Gemini's suggestions are never applied automatically.

**In-game (use B):**
- Every AI reply is shown with an 「AI・未確認」 (AI, unchecked) badge, and nothing from it enters review automatically. That's the anti-goal in the design.
- Handle `429` (quota used up) and offline cleanly: the NPC says something like 「今ちょっと忙しいので、また後で！」 ("I'm a bit busy right now, maybe later!") and the quest carries on.
- Keep requests rare: one call per player message and none in the background. Cache the answer-check results.

## Privacy
On the **free tier**, Google may use prompts and responses to improve its products, and human reviewers may read them. Users in the EEA, Switzerland or the UK get paid-tier data terms even on free quota. Either way, **send only game content**: no personal notes, no real names. Apps made *for others* in the EEA, Switzerland or the UK must use the paid tier. That only matters if the game is ever shared. Re-check Google's current Gemini API terms before relying on this.
