import Phaser from 'phaser'
import { bus } from './bus'
import { shouldHandleKey, shouldPreventDefault } from './keys'
import { dirDelta, stepTarget, type Dir, type Pos } from './grid'
import { spawnTile } from './spawn'
import { coverZoom } from './viewport'

const TILE = 16
const FRAME = 0x2a2440

/** Resolves true once DotGothic16 is loaded; false where document.fonts is missing or the load fails. */
function pixelFontReady(): Promise<boolean> {
  const fonts = typeof document !== 'undefined' ? document.fonts : undefined
  if (!fonts?.load) return Promise.resolve(false)
  return fonts.load("14px 'DotGothic16'", '！').then((faces) => faces.length > 0, () => false)
}
const STEP_MS = 120

export class TownScene extends Phaser.Scene {
  private player!: Phaser.GameObjects.Image
  private pos: Pos = { x: 0, y: 0 }
  private facing: Dir = 'down'
  private moving = false
  private uiOpen = false
  private buildings!: Phaser.Tilemaps.TilemapLayer
  private triggers = new Map<string, string>() // "x,y" -> location
  private marks = new Map<string, Phaser.GameObjects.Container>()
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

  private onTeleport = ({ location }: { location: string }) => {
    const door = [...this.triggers].find(([, loc]) => loc === location)?.[0]
    if (!door) return
    const [dx, dy] = door.split(',').map(Number) as [number, number]
    const m = this.buildings.tilemap
    const to = spawnTile({ x: dx, y: dy }, (x, y) => x < 0 || y < 0 || x >= m.width || y >= m.height || this.buildings.hasTileAt(x, y))
    this.tweens.killTweensOf(this.player)
    this.moving = false
    this.pos = to
    this.player.setPosition(to.x * TILE + 8, to.y * TILE + 8)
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
    map.createLayer('outline', ts) // building outlines on outer edges only (no seams between tiles)

    // Player: frame-outlined silhouette, dark hair, face, teal shirt (visual direction D).
    const g = this.make.graphics({ x: 0, y: 0 }, false)
    g.fillStyle(FRAME).fillRect(4, 0, 8, 1).fillRect(3, 1, 10, 14).fillRect(4, 15, 8, 1)
    g.fillStyle(0x3a2a30).fillRect(4, 1, 8, 3)
    g.fillStyle(0xf6d2b8).fillRect(4, 4, 8, 4)
    g.fillStyle(FRAME).fillRect(6, 5, 1, 2).fillRect(9, 5, 1, 2)
    g.fillStyle(0x128a7d).fillRect(4, 9, 8, 5)
    g.generateTexture('player', TILE, TILE)
    g.destroy()

    for (const o of map.getObjectLayer('triggers')?.objects ?? []) {
      const tx = Math.floor((o.x ?? 0) / TILE), ty = Math.floor((o.y ?? 0) / TILE)
      if (o.name === 'spawn') this.pos = { x: tx, y: ty }
      const loc = (o.properties as { name: string; value: string }[] | undefined)?.find((p) => p.name === 'location')?.value
      if (loc) {
        this.triggers.set(`${tx},${ty}`, loc)
        // Quest marker 「！」: yellow rounded box with a frame border and a hard offset shadow.
        const box = this.add.graphics()
        box.fillStyle(FRAME, 0.35).fillRoundedRect(-5, -6, 12, 14, 3)
        box.fillStyle(0xffd23f).fillRoundedRect(-6, -7, 12, 14, 3)
        box.lineStyle(2, FRAME).strokeRoundedRect(-6, -7, 12, 14, 3)
        const t = this.add.container(tx * TILE + 8, ty * TILE - 8, [box]).setDepth(10).setVisible(false)
        this.tweens.add({ targets: t, y: t.y - 4, duration: 400, yoyo: true, repeat: -1 })
        this.marks.set(loc, t)
      }
    }

    // Phaser rasterizes text once, so the 「！」 glyph is added only after DotGothic16 has loaded
    // (fonts.check() can report true before the face is ready). Markers start hidden, so nothing flashes.
    const labels = (map.getObjectLayer('labels')?.objects ?? []).flatMap((o) => {
      const text = (o.properties as { name: string; value: string }[] | undefined)?.find((p) => p.name === 'text')?.value
      return text ? [{ x: o.x ?? 0, y: o.y ?? 0, text }] : []
    })
    void pixelFontReady().then((loaded) => {
      if (!this.sys.isActive()) return // scene shut down meanwhile
      // Building names: a cream plate with a frame border on the roof row (visual direction D).
      for (const l of labels) {
        const t = this.add.text(l.x, l.y, l.text, {
          fontFamily: "'DotGothic16', sans-serif", fontStyle: loaded ? 'normal' : 'bold', fontSize: '10px', color: '#2a2440',
        }).setOrigin(0.5).setResolution(4).setDepth(4)
        const w = Math.ceil(t.width) + 8, h = 13
        this.add.graphics().setDepth(3)
          .fillStyle(FRAME, 0.35).fillRoundedRect(l.x - w / 2 + 1, l.y - h / 2 + 1, w, h, 3)
          .fillStyle(0xfff6e0).fillRoundedRect(l.x - w / 2, l.y - h / 2, w, h, 3)
          .lineStyle(1.5, FRAME).strokeRoundedRect(l.x - w / 2, l.y - h / 2, w, h, 3)
      }
      for (const c of this.marks.values()) {
        if (!c.scene) continue // scene shut down meanwhile
        c.add(this.add.text(0, 0, '！', {
          fontFamily: "'DotGothic16', sans-serif", fontStyle: loaded ? 'normal' : 'bold', fontSize: '11px', color: '#2a2440',
        }).setOrigin(0.5).setResolution(3))
      }
    })

    this.player = this.add.image(this.pos.x * TILE + 8, this.pos.y * TILE + 8, 'player').setDepth(5)
    const cam = this.cameras.main
    cam.setBounds(0, 0, map.widthInPixels, map.heightInPixels).startFollow(this.player, true)
    // Whole-number zoom that covers the window; recomputed when the window (and so the RESIZE canvas) changes.
    const fit = (size: Phaser.Structs.Size = this.scale.gameSize) => {
      cam.setSize(size.width, size.height)
      cam.setZoom(coverZoom(size.width, size.height, map.widthInPixels, map.heightInPixels))
    }
    fit()
    this.scale.on(Phaser.Scale.Events.RESIZE, fit)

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
    bus.on('teleport', this.onTeleport)
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      window.removeEventListener('keydown', this.onKeyDown)
      this.scale.off(Phaser.Scale.Events.RESIZE, fit)
      bus.off('ui-open', this.onOpen)
      bus.off('ui-close', this.onClose)
      bus.off('markers', this.onMarkers)
      bus.off('teleport', this.onTeleport)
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
