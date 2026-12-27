// The whole game compiled with the real dictionary, built once per worker. The files that use it run in the
// "full-build" project (vitest.config.ts): one worker without isolation, so they all share this one build.
// Treat the result as read-only.
import { buildContent, type ContentBuild } from '../../scripts/lib/pipeline'

let build: Promise<ContentBuild> | undefined

export function fullBuild(): Promise<ContentBuild> {
  build ??= buildContent()
  return build
}
