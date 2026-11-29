import Phaser from 'phaser'
import { TownScene } from './TownScene'

export function createGame(parent: HTMLElement): Phaser.Game {
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: 480,
    height: 320,
    pixelArt: true,
    backgroundColor: '#1b2b1b',
    scale: { mode: Phaser.Scale.NONE, zoom: 3 },
    scene: [TownScene],
  })
}
