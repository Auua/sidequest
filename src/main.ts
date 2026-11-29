import '@fontsource/noto-sans-jp/400.css'
import '@fontsource/noto-sans-jp/700.css'
import '@fontsource/dotgothic16/400.css'
import './ui/styles.css'
import { App } from './app'
import { createGame } from './game/createGame'

const get = (id: string): HTMLElement => {
  const e = document.getElementById(id)
  if (!e) throw new Error(`#${id} missing from index.html`)
  return e
}

const els = { game: get('game'), ui: get('ui'), hud: get('hud') }
new App(els, { mountGame: (parent) => createGame(parent) }).start().catch((e: unknown) => {
  console.error(e)
  const msg = document.createElement('p')
  msg.className = 'fatal'
  msg.textContent = 'ゲームを読み込めませんでした。'
  els.ui.replaceChildren(msg)
})
