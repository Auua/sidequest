import '@fontsource/noto-sans-jp/400.css'
import '@fontsource/noto-sans-jp/700.css'
import '@fontsource/dotgothic16/400.css'
import './ui/styles.css'

const ui = document.querySelector<HTMLDivElement>('#ui')!
ui.innerHTML = `<p style="font-family:'DotGothic16';font-size:2rem">サイドクエスト</p>
<p style="font-family:'Noto Sans JP'"><ruby>準備中<rt>じゅんびちゅう</rt></ruby>です。</p>`
