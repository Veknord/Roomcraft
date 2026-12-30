import Phaser from 'phaser'
import { furniture } from './furniture'
import { room } from './room'
import {
  backToFront, center, contains, dimensions, height, ids, project,
  side, unproject, width, type Id, type Placed, type Point,
} from './level'

type Sprite = { image: HTMLCanvasElement, alpha: Uint8ClampedArray, thumb: HTMLCanvasElement }
type Preview = { id: Id, pos: Placed | null, valid: boolean }
const baseX = 120, baseY = 140
const reduced = matchMedia('(prefers-reduced-motion: reduce)')

function sprite(id: Id): Sprite {
  const image = furniture(id)
  const { width: w, height: h } = image
  const alpha = image.getContext('2d')!.getImageData(0,0,w,h).data
  let l = w, r = 0, t = h, b = 0
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!alpha[(x+y*w)*4+3]) continue
      l = Math.min(l,x); r = Math.max(r,x); t = Math.min(t,y); b = Math.max(b,y)
    }
  }
  const thumb = document.createElement('canvas')
  thumb.width = r-l+1
  thumb.height = b-t+1
  thumb.getContext('2d')!.drawImage(image, -l, -t)
  return { image, alpha, thumb }
}

export const art = new Map(ids.map(id => [id, sprite(id)]))

function silhouette(piece: Placed, p: Point) {
  const { alpha, image } = art.get(piece.id)!
  const c = center(piece)
  const x = baseX + (piece.turned ? -1-Math.floor(p.x-c.x) : Math.floor(p.x-c.x))
  const y = baseY + Math.floor(p.y-c.y)
  return x >= 0 && x < image.width && y >= 0 && y < image.height &&
    alpha[(x+y*image.width)*4+3] > 48
}

export function pick(board: Placed[], point: Point) {
  const near = backToFront(board).reverse()
  return near.find(p => silhouette(p,point)) ?? near.find(p => contains(p,unproject(point)))
}

function polygon(g: CanvasRenderingContext2D, p: Placed, scale = 1) {
  const { w, h } = dimensions(p)
  const c = center(p)
  g.beginPath()
  for (const [x,y] of [[0,0],[w,0],[w,h],[0,h]]) {
    const pt = project(p.x+x,p.y+y)
    g.lineTo(c.x + (pt.x-c.x)*scale, c.y + (pt.y-c.y)*scale)
  }
  g.closePath()
}

function drawPiece(g: CanvasRenderingContext2D, p: Placed, offset = 0) {
  const { x, y } = center(p)
  g.save()
  g.translate(x, y-offset)
  if (p.turned) g.scale(-1,1)
  if (p.id === 'lamp') {
    const glow = g.createRadialGradient(0,-56,3,0,-56,34)
    glow.addColorStop(0,'#ffec72ac'); glow.addColorStop(1,'#ffc54000')
    g.fillStyle = glow
    g.fillRect(-34,-90,68,68)
  }
  g.drawImage(art.get(p.id)!.image, -baseX, -baseY)
  g.restore()
}

function shadow(g: CanvasRenderingContext2D, p: Placed) {
  if (p.id === 'rug') return
  const { x, y } = center(p)
  g.save()
  g.translate(2, 2)
  g.fillStyle = '#5223334f'
  if (p.id === 'lamp' || p.id === 'plant') {
    g.beginPath()
    g.ellipse(x,y,16,8,0,0,2*Math.PI)
  } else polygon(g, p, .96)
  g.fill()
  g.restore()
}

function grid(g: CanvasRenderingContext2D) {
  g.beginPath()
  for (let n = 0; n <= side; n++) {
    for (const [a,b] of [[project(n,0),project(n,side)], [project(0,n),project(side,n)]]) {
      g.moveTo(a.x,a.y)
      g.lineTo(b.x,b.y)
    }
  }
  g.strokeStyle = '#64324680'; g.lineWidth = 1.5; g.stroke()
  g.strokeStyle = '#fff5bbe8'; g.lineWidth = .8; g.stroke()
}

function ghost(g: CanvasRenderingContext2D, { pos, valid }: Preview) {
  if (!pos) return
  polygon(g, pos)
  g.fillStyle = valid ? '#4bf0a091' : '#f13a5985'
  g.strokeStyle = valid ? '#17634b' : '#912842'
  g.lineWidth = 3
  g.fill(); g.stroke()
  g.strokeStyle = valid ? '#afff9d' : '#ff8583'
  g.lineWidth = 1.5; g.stroke()
  g.globalAlpha = valid ? .83 : .58
  drawPiece(g,pos,6)
  g.globalAlpha = 1
  const { w, h } = dimensions(pos)
  const { x, y } = project(pos.x+w,pos.y+h)
  g.fillStyle = valid ? '#1e7653' : '#aa2a46'
  g.fillRect(x-6,y-5,13,11)
  g.fillRect(x-5,y-6,11,13)
  g.fillStyle = '#fffbd9'
  for (let i=0; i<6; i++) {
    g.fillRect(x+2-i,y-3+i,2,2)
    if (!valid) g.fillRect(x-3+i,y-3+i,2,2)
    else if (i<3) g.fillRect(x-4+i,y+i,2,2)
  }
}

// Phaser keeps a fixed world. CSS fits it to the laptop or phone and the
// input controller maps screen points back to these same logical pixels.
export class Loft extends Phaser.Scene {
  private floor = room()
  private layer = document.createElement('canvas')
  private g = this.layer.getContext('2d')!
  private board: Placed[] = []
  private preview?: Preview
  private motion?: Phaser.Tweens.Tween
  private sparkle?: Phaser.Tweens.Tween

  constructor(private ready: () => void) {
    super('loft')
  }

  create() {
    this.layer.width = width
    this.layer.height = height
    this.g.imageSmoothingEnabled = false
    this.textures.addCanvas('loft', this.layer)
    this.add.image(0,0,'loft').setOrigin(0)
    this.redraw()
    this.ready()
  }

  show(board: Placed[], preview?: Preview) {
    this.board = board
    this.preview = preview
    this.motion?.stop()
    this.redraw()
  }

  land(piece: Placed, finished: boolean) {
    if (reduced.matches) return
    this.motion = this.tweens.addCounter({
      from: 6, to: 0, duration: 220, ease: 'Bounce.out',
      onUpdate: tween => this.redraw(piece, Math.round(tween.getValue() ?? 0)),
      onComplete: () => this.redraw()
    })
    this.sparkle?.stop()
    const { x, y } = center(piece)
    const stars = Array.from({ length: finished ? 48 : 7 }, (_,i) =>
      this.add.star(finished ? 35 + Math.random()*306 : x+(Math.random()-.5)*53,
        finished ? 115 + Math.random()*145 : y, 4, .9, 2+Math.random()*1.7,
        [0xffed88,0xffffee,0xffac55][i%3]))
    this.sparkle = this.tweens.add({
      targets: stars, y: '-=' + (finished ? 75 : 28), alpha: 0,
      duration: finished ? 1600 : 510, ease: 'Sine.out',
      onComplete: () => stars.forEach(s => s.destroy()),
      onStop: () => stars.forEach(s => s.destroy())
    })
  }

  private redraw(landing?: Placed, lift = 0) {
    const g = this.g
    g.clearRect(0,0,width,height)
    g.drawImage(this.floor,0,0)
    const sorted = backToFront(this.board)
    const isMoving = (p: Placed) => p.id === this.preview?.id
    const rug = sorted.find(p => p.id === 'rug')
    if (rug) {
      g.globalAlpha = isMoving(rug) ? .26 : 1
      drawPiece(g,rug,landing === rug ? lift : 0)
      g.globalAlpha = 1
    }
    for (const p of sorted) if (!isMoving(p)) shadow(g,p)
    if (this.preview) grid(g)
    for (const p of sorted) {
      if (p === rug) continue
      g.globalAlpha = isMoving(p) ? .26 : 1
      drawPiece(g,p,landing === p ? lift : 0)
      g.globalAlpha = 1
    }
    if (this.preview) ghost(g, this.preview)
  }
}
