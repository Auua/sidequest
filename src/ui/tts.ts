/** Speak Japanese text with the browser's speech synthesis; silently does nothing where unavailable. */
export function speak(text: string): void {
  const g = globalThis as { speechSynthesis?: SpeechSynthesis; SpeechSynthesisUtterance?: typeof SpeechSynthesisUtterance }
  const synth = g.speechSynthesis
  const Utterance = g.SpeechSynthesisUtterance
  if (!synth || !Utterance || !text) return
  synth.cancel()
  const u = new Utterance(text)
  u.lang = 'ja-JP'
  synth.speak(u)
}
