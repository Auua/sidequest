import Phaser from 'phaser'
import { bus } from './bus'
import { shouldHandleKey, shouldPreventDefault } from './keys'
import { dirDelta, stepTarget, type Dir, type Pos } from './grid'

const TILE = 16
const STEP_MS = 120

export class TownScene extends Phaser.Scene {
  private player!: Phaser.GameObjects.Image
  private pos: Pos = { x: 0, y: 0 }
  private facing: Dir = 'down'
  private moving = false
  private uiOpen = false
  private buildings!: Phaser.Tilemaps.TilemapLayer
  private triggers = new Map<string, string>() // "x,y" -> location
  private marks = new Map<string, Phaser.GameObjects.Text>()
  private keys!: Record<Dir | 'enter' | 'space', Phaser.Input.Keyboard.Key>
  private onOpen = () => { this.uiOpen = true; this.input.keyboard?.resetKeys() }
  private onClose = () => { this.uiOpen = false; this.input.keyboard?.resetKeys() }
  private onKeyDown = (e: KeyboardEvent) => {
    const el = e.target as HTMLElement | null
    const info = { tag: el?.tagName, editable: !!el?.isContentEditable, ctrlKey: e.ctrlKey, metaKey: e.metaKey, altKey: e.altKey }
    if (this.keyCodes.has(e.code) && shouldPreventDefault(this.uiOpen, info)) e.preventDefault()
  }
  private keyCodes = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', 'Space'])
  private onMarkers = ({ active }: { active: string | null }) => {
    this.marks.forEach((t, loc) => t.setVisible(loc === active))
  }

  constructor() { super('town') }

  preload(): void {
    this.load.tilemapTiledJSON('town', 'maps/town.json')
    this.load.image('tiles', 'assets/tiles/placeholder.png')
  }

  create(): void {
    const map = this.make.tilemap({ key: 'town' })
    const ts = map.addTilesetImage('placeholder', 'tiles')!
    map.createLayer('ground', ts)
    this.buildings = map.createLayer('buildings', ts)!

    const g = this.make.graphics({ x: 0, y: 0 }, false)
    g.fillStyle(0x2a2a5a).fillRect(3, 2, 10, 12).fillStyle(0xf0c8a0).fillRect(4, 1, 8, 6)
    g.fillStyle(0xe05050).fillRect(3, 0, 10, 3).generateTexture('player', TILE, TILE)
    g.destroy()

    for (const o of map.getObjectLayer('triggers')?.objects ?? []) {
      const tx = Math.floor((o.x ?? 0) / TILE), ty = Math.floor((o.y ?? 0) / TILE)
      if (o.name === 'spawn') this.pos = { x: tx, y: ty }
      const loc = (o.properties as { name: string; value: string }[] | undefined)?.find((p) => p.name === 'location')?.value
      if (loc) {
        this.triggers.set(`${tx},${ty}`, loc)
        const t = this.add.text(tx * TILE + 8, ty * TILE - 6, '！', {
          fontFamily: 'DotGothic16, sans-serif', fontSize: '14px', color: '#ffe14d', stroke: '#000', strokeThickness: 3,
        }).setOrigin(0.5).setDepth(10).setVisible(false)
        this.tweens.add({ targets: t, y: t.y - 4, duration: 400, yoyo: true, repeat: -1 })
        this.marks.set(loc, t)
      }
    }

    this.player = this.add.image(this.pos.x * TILE + 8, this.pos.y * TILE + 8, 'player').setDepth(5)
    this.cameras.main.setBounds(0, 0, map.widthInPixels, map.heightInPixels).startFollow(this.player, true)

    const kb = this.input.keyboard!
    const K = Phaser.Input.Keyboard.KeyCodes
    this.keys = {
      up: kb.addKey(K.UP, false), down: kb.addKey(K.DOWN, false), left: kb.addKey(K.LEFT, false), right: kb.addKey(K.RIGHT, false),
      enter: kb.addKey(K.ENTER, false), space: kb.addKey(K.SPACE, false),
    }
    // No Phaser global capture: it would preventDefault on window for every key and break HTML
    // inputs/buttons. We preventDefault ourselves, only when the game is the key target.
    window.addEventListener('keydown', this.onKeyDown)

    bus.on('ui-open', this.onOpen)
    bus.on('ui-close', this.onClose)
    bus.on('markers', this.onMarkers)
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      window.removeEventListener('keydown', this.onKeyDown)
      bus.off('ui-open', this.onOpen)
      bus.off('ui-close', this.onClose)
      bus.off('markers', this.onMarkers)
    })
    bus.emit('town-ready')
  }

  update(): void {
    const ae = document.activeElement as HTMLElement | null
    if (!shouldHandleKey(this.uiOpen, { tag: ae?.tagName, editable: !!ae?.isContentEditable })) {
      // Keys pressed in HTML controls must not latch into the game.
      this.input.keyboard?.resetKeys()
      return
    }
    if (!this.moving) {
      const k = this.keys
      if (Phaser.Input.Keyboard.JustDown(k.enter) || Phaser.Input.Keyboard.JustDown(k.space)) {
        this.interact()
        return
      }
      const dir = (['up', 'down', 'left', 'right'] as const).find((d) => k[d].isDown)
      if (dir) this.tryMove(dir)
    }
  }

  private interact(): void {
    const d = dirDelta(this.facing)
    const loc = this.triggers.get(`${this.pos.x},${this.pos.y}`) ?? this.triggers.get(`${this.pos.x + d.x},${this.pos.y + d.y}`)
    if (loc) bus.emit('interact', { location: loc })
  }

  private tryMove(dir: Dir): void {
    this.facing = dir
    const next = stepTarget(this.pos, dir, (x, y) => {
      const m = this.buildings.tilemap
      return x < 0 || y < 0 || x >= m.width || y >= m.height || this.buildings.hasTileAt(x, y)
    })
    if (next.x === this.pos.x && next.y === this.pos.y) return
    this.pos = next
    this.moving = true
    this.tweens.add({
      targets: this.player, x: next.x * TILE + 8, y: next.y * TILE + 8, duration: STEP_MS,
      onComplete: () => { this.moving = false },
    })
  }
}
