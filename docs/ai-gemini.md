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
   GEMINI_MODEL=gemini-flash-latest
   ```
   `gemini-flash-latest` is an alias that follows the current Flash model. Pin a specific model id instead if you want results that don't change.
3. Check the rate-limit page in AI Studio for your project. Free limits are **per project**, change often, and are small for Flash models (from tens to a few hundred requests per day). Pro-class models may have no free quota at all.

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

// src/ai/gemini.ts
import { GoogleGenAI } from '@google/genai'
export function geminiModel(apiKey: string, model = 'gemini-flash-latest'): LanguageModel {
  const ai = new GoogleGenAI({ apiKey })
  return {
    name: `gemini:${model}`,
    async generate({ system, prompt, json }) {
      const res = await ai.models.generateContent({
        model,
        contents: prompt,
        config: { systemInstruction: system, ...(json ? { responseMimeType: 'application/json' } : {}) },
      })
      return res.text ?? ''
    },
  }
}
```
An `ollamaModel()` adapter (local, fully free and private, e.g. a Qwen model) implements the same interface, so the two can be swapped in settings.

**Cross-checker (use A):** `scripts/ai-review.ts <questId>` reads `review/<id>.md` (from `npm run export-review`) and the prompt in `content/REVIEWING.md`. It asks for JSON `[{node, problem, fix}]` and adds a dated run section to `content/reviews/<id>.md` (earlier runs and the Decisions section are kept). You or Claude then decide which fixes to apply. Gemini's suggestions are never applied automatically.

**In-game (use B):**
- Every AI reply is shown with an 「AI・未確認」 (AI, unchecked) badge, and nothing from it enters review automatically. That's the anti-goal in the design.
- Handle `429` (quota used up) and offline cleanly: the NPC says something like 「今ちょっと忙しいので、また後で！」 ("I'm a bit busy right now, maybe later!") and the quest carries on.
- Keep requests rare: one call per player message and none in the background. Cache the answer-check results.

## Privacy
On the **free tier**, Google may use prompts and responses to improve its products, and human reviewers may read them. Users in the EEA, Switzerland or the UK get paid-tier data terms even on free quota. Either way, **send only game content**: no personal notes, no real names. Apps made *for others* in the EEA, Switzerland or the UK must use the paid tier. That only matters if the game is ever shared. Re-check Google's current Gemini API terms before relying on this.
