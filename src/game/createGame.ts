import Phaser from 'phaser'
import { TownScene } from './TownScene'

/** The canvas fills its parent (#game is fixed to the viewport); TownScene picks a whole-number zoom to cover it. */
export function createGame(parent: HTMLElement): Phaser.Game {
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    pixelArt: true,
    roundPixels: true,
    backgroundColor: '#8fc79a', // lawn, never a dark strip
    scale: { mode: Phaser.Scale.RESIZE, width: '100%', height: '100%' },
    scene: [TownScene],
  })
}
