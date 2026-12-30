import Phaser from 'phaser'
import './style.css'
import { icons, paint } from './icons'
import { startSky } from './sky'
import { Loft, art, pick } from './scene'
import {
  center, dimensions, fits, height, ids, pieces, side, snap, width,
  type Id, type Piece, type Placed, type Point,
} from './level'

const get = <T extends HTMLElement = HTMLElement>(q: string) => document.querySelector<T>(q)!
const game = get('#game')
const tray = get('#tray')
const statusText = get('#status span')
const floating = get<HTMLCanvasElement>('#floating')
const dialog = get<HTMLDialogElement>('#modal')
const accept = get<HTMLButtonElement>('#accept')
const cancel = get<HTMLButtonElement>('#cancel')
const rotateButton = get<HTMLButtonElement>('#rotate')
const undoButton = get<HTMLButtonElement>('#undo')
const cards = new Map<Id, HTMLButtonElement>()
const history: Placed[][] = []
let board: Placed[] = []
let selected: Piece | undefined
let candidate: Placed | null = null
type Gesture = { pointer: number, x: number, y: number, moved: boolean, source: 'room' | 'card' | 'target' }
let drag: Gesture | undefined
let messageTimer = 0, victoryTimer = 0
let sound = true
let audio: AudioContext | undefined

function effect(kind: 'lift' | 'drop' | 'error' | 'win') {
  if (!sound || !window.AudioContext) return
  try {
    audio ??= new AudioContext()
    if (audio.state === 'suspended') void audio.resume()
    const { currentTime: start } = audio
    const osc = audio.createOscillator(), gain = audio.createGain()
    const [from, to, length] = {
      lift: [320,680,.075], drop: [255,87,.13], error: [148,69,.17], win: [310,1230,.38],
    }[kind]
    osc.type = kind === 'error' ? 'triangle' : 'sine'
    osc.frequency.setValueAtTime(from,start)
    osc.frequency.exponentialRampToValueAtTime(to,start+length)
    gain.gain.setValueAtTime(.0001,start)
    gain.gain.exponentialRampToValueAtTime(.085,start+.008)
    gain.gain.exponentialRampToValueAtTime(.0001,start+length)
    osc.connect(gain).connect(audio.destination)
    osc.start(start); osc.stop(start+length)
  } catch { sound = false; updateSound() }
}

function updateSound() {
  get('#sound').setAttribute('aria-pressed',String(sound))
  paint(get('#sound canvas'),sound ? 'sound' : 'mute')
}

function localPoint(e: PointerEvent): Point {
  const box = game.getBoundingClientRect()
  return { x: (e.clientX-box.left)*width/box.width, y: (e.clientY-box.top)*height/box.height }
}

function inside(element: HTMLElement, e: PointerEvent) {
  const r = element.getBoundingClientRect()
  return e.clientX >= r.left && e.clientX < r.right && e.clientY >= r.top && e.clientY < r.bottom
}

function status() {
  if (selected) {
    if (candidate && !fits(candidate,board)) return 'That spot is taken'
    return pieces[selected.id].name + (candidate ? (drag ? ' · Drop to place' : ' · Ready to place') : ' · Choose a spot')
  }
  return board.length === ids.length ? 'Room complete!' : 'Drag furniture into the room'
}

function tell(message: string) {
  window.clearTimeout(messageTimer)
  statusText.textContent = message
  messageTimer = window.setTimeout(() => { statusText.textContent = status() }, 1650)
}

function preview() {
  window.clearTimeout(messageTimer)
  statusText.textContent = status()
  scene.show(board, selected && {
    id: selected.id, pos: candidate, valid: !!candidate && fits(candidate,board),
  })
}

function refresh() {
  for (const [id,card] of cards) {
    const placed = board.some(p => p.id === id)
    card.classList.toggle('placed',placed)
    card.setAttribute('aria-pressed',String(selected?.id === id))
    card.setAttribute('aria-label',(placed ? 'Move ' : 'Place ') + pieces[id].name)
  }
  get('#count').textContent = board.length + ' / ' + ids.length + ' placed'
  Array.from(get('#meter').children).forEach((el,i) => el.classList.toggle('full', i < board.length))
  undoButton.disabled = history.length === 0
  game.style.cursor = selected ? 'crosshair' : 'default'
  preview()
}

function clearSelection() {
  selected = undefined
  drag = undefined
  candidate = null
  floating.hidden = true
  document.body.style.cursor = ''
  window.clearTimeout(victoryTimer)
  refresh()
}

function select(id: Id) {
  window.clearTimeout(victoryTimer)
  const old = board.find(p => p.id === id)
  selected = { id, turned: old?.turned ?? false }
  candidate = old ?? null
  const source = art.get(id)!.image
  floating.width = source.width; floating.height = source.height
  floating.getContext('2d')!.drawImage(source,0,0)
  effect('lift')
  refresh()
}

function change(next: Placed[]) {
  history.push(board)
  if (history.length > 100) history.shift()
  board = next
  clearSelection()
}

function place() {
  const p = candidate
  if (!p || !fits(p,board)) {
    const reason = p ? 'That spot is taken' : 'Aim for the wooden floor'
    clearSelection()
    tell(reason)
    effect('error')
    return
  }
  const old = board.find(item => item.id === p.id)
  if (old && old.x === p.x && old.y === p.y && old.turned === p.turned) {
    clearSelection()
    return
  }
  const finished = !old && board.length === ids.length-1
  change([...board.filter(item => item.id !== p.id),p])
  scene.land(p,finished)
  effect(finished ? 'win' : 'drop')
  if (finished) victoryTimer = window.setTimeout(() => modal('won'), 900)
}

function putBack() {
  if (!selected) return
  const { id } = selected
  if (!board.some(p => p.id === id)) { clearSelection(); return }
  change(board.filter(p => p.id !== id))
  effect('drop')
}

function undo() {
  const previous = history.pop()
  if (!previous) return
  board = previous
  clearSelection()
  effect('drop')
}

function rotate() {
  if (!selected) { tell('Pick a piece to rotate'); return }
  selected.turned = !selected.turned
  if (candidate) candidate = snap(selected,center(candidate))
  floating.style.scale = selected.turned ? '-1 1' : '1'
  effect('lift')
  preview()
}

function mousePreview(e: PointerEvent) {
  if (!selected) return
  candidate = snap(selected,localPoint(e))
  floating.hidden = !!candidate || !drag?.moved
  if (!floating.hidden) {
    floating.style.width = game.getBoundingClientRect().width*floating.width/width + 'px'
    floating.style.left = e.clientX + 'px'
    floating.style.top = e.clientY + 'px'
    floating.style.scale = selected.turned ? '-1 1' : '1'
  }
  preview()
  if (drag?.moved && inside(tray,e) && board.some(p => p.id === selected!.id))
    statusText.textContent = 'Drop to put it back'
}

function press(e: PointerEvent, id?: Id) {
  if (drag || !e.isPrimary || e.button !== 0 || dialog.open) return
  let source: Gesture['source']
  if (id) {
    select(id)
    source = 'card'
  } else if (selected) {
    source = 'target'
    mousePreview(e)
  } else {
    const target = pick(board,localPoint(e))
    if (!target) return
    select(target.id)
    source = 'room'
  }
  e.preventDefault()
  const origin = e.currentTarget as HTMLElement
  origin.setPointerCapture(e.pointerId)
  drag = { pointer: e.pointerId, x: e.clientX, y: e.clientY, moved: false, source }
  document.body.style.cursor = 'grabbing'
}

function move(e: PointerEvent) {
  if (!drag) {
    if (dialog.open || e.pointerType === 'touch' || !inside(game,e)) return
    if (selected) mousePreview(e)
    else game.style.cursor = pick(board,localPoint(e)) ? 'grab' : 'default'
    return
  }
  if (e.pointerId !== drag.pointer) return
  if (Math.hypot(e.clientX-drag.x, e.clientY-drag.y) >= 5) drag.moved = true
  if (drag.moved) mousePreview(e)
}

function release(e: PointerEvent) {
  if (drag?.pointer !== e.pointerId) return
  const { moved, source } = drag
  drag = undefined
  document.body.style.cursor = ''
  floating.hidden = true
  // A short tap picks up a piece. A subsequent tap can target the floor.
  if (!moved && source !== 'target') {
    if (source === 'card') candidate = null
    preview()
    return
  }
  if (inside(tray,e)) { putBack(); return }
  mousePreview(e)
  place()
}

function keyboard(e: KeyboardEvent) {
  if (dialog.open || e.metaKey || e.altKey || e.ctrlKey) return
  if (e.key === 'Escape') { clearSelection(); return }
  if (e.key.toLowerCase() === 'r') { rotate(); return }
  if (e.key.toLowerCase() === 'z') { undo(); return }
  if (!selected || drag) return
  if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); putBack(); return }
  if (e.key === 'Enter' || e.key === ' ') {
    if (document.activeElement?.tagName === 'BUTTON') return
    e.preventDefault()
    if (candidate) place()
    return
  }
  const directions: Record<string, [number,number]> = {
    ArrowLeft: [-1,0], ArrowRight: [1,0], ArrowUp: [0,-1], ArrowDown: [0,1],
  }
  const delta = directions[e.key]
  if (!delta) return
  e.preventDefault()
  game.focus({preventScroll:true})
  const { w,h } = dimensions(selected)
  const x = Math.max(0, Math.min(side-w,(candidate?.x ?? 2) + delta[0]))
  const y = Math.max(0, Math.min(side-h,(candidate?.y ?? 2) + delta[1]))
  candidate = { ...selected,x,y }
  preview()
}

function reset() {
  history.length = 0
  board = []
  clearSelection()
  effect('drop')
}

function modal(kind: 'won' | 'reset' | 'help') {
  clearSelection()
  const won = kind === 'won', help = kind === 'help'
  get('#modal-heading').textContent = help ? 'How to play' : won ? 'Room complete!' : 'Reset room?'
  get('#message').innerHTML = help ?
    '<p>Place all eight pieces to finish Little Loft. Any arrangement works.</p>' +
    '<p>Drag a piece or tap it, then tap the floor. Green means it fits. The rug can go under anything.</p>' +
    '<p>Pick up a piece to rotate it with R or move it with the arrow keys and Enter. Esc cancels.</p>' +
    '<p>Drag it back to the tray to put it away. Press Z to undo.</p>' :
    won ? 'All eight pieces are in place. Welcome home!' : 'Return all the furniture to the tray and start again?'
  cancel.hidden = help
  cancel.textContent = won ? 'View room' : 'Cancel'
  accept.textContent = help ? 'Got it' : won ? 'Play again' : 'Reset room'
  cancel.onclick = () => dialog.close()
  accept.onclick = () => { dialog.close(); if (!help) reset() }
  dialog.showModal()
  const initial = help ? accept : cancel
  initial.focus()
}

// Touch browsers can suppress synthesized clicks following a cancelled drag.
// Complete taps directly, retaining native clicks for mouse and keyboard.
function enableTaps(button: HTMLButtonElement) {
  button.addEventListener('touchend', e => {
    if (!e.cancelable || e.touches.length || button.disabled) return
    const { clientX, clientY } = e.changedTouches[0]
    e.preventDefault()
    if (button.contains(document.elementFromPoint(clientX,clientY))) button.click()
  }, { passive: false })
}

function setup() {
  document.querySelectorAll<HTMLButtonElement>('button:not(.item)').forEach(enableTaps)
  for (const id of ids) {
    const card = document.createElement('button')
    card.className = 'item'
    card.dataset.id = id
    card.innerHTML = '<div class="art"></div><span>' + pieces[id].name + '</span><canvas class="tick"></canvas>'
    card.querySelector('.art')!.append(art.get(id)!.thumb)
    paint(card.querySelector('.tick')!, 'check')
    card.addEventListener('pointerdown', e => press(e,id))
    card.addEventListener('click', e => {
      if (e.detail !== 0) return
      select(id)
      game.focus({preventScroll:true})
      candidate ??= { ...selected!, x: 2, y: 2 }
      preview()
    })
    cards.set(id,card)
    get('#inventory').append(card)
    get('#meter').append(document.createElement('span'))
  }
  game.addEventListener('pointerdown',e => press(e))
  window.addEventListener('pointermove',move)
  window.addEventListener('pointerup',release)
  for (const event of ['pointercancel','lostpointercapture'] as const) {
    window.addEventListener(event,e => { if (drag?.pointer === e.pointerId) clearSelection() })
  }
  window.addEventListener('blur',() => { if (drag) clearSelection() })
  window.addEventListener('keydown', () => document.body.classList.add('keyboard'))
  window.addEventListener('pointerdown', () => document.body.classList.remove('keyboard'))
  window.addEventListener('keydown',keyboard)
  get('#sound').onclick = () => { sound = !sound; updateSound(); effect('lift') }
  get('#help').onclick = () => modal('help')
  get('#reset').onclick = () => {
    if (board.length) modal('reset')
    else { reset(); tell('Ready to decorate') }
  }
  undoButton.onclick = undo
  rotateButton.onclick = rotate
  refresh()
}

icons()
startSky(get('#sky'))
const scene = new Loft(setup)
new Phaser.Game({
  type: Phaser.CANVAS, transparent: true, parent: game, width, height,
  scene, pixelArt: true, banner: false, audio: { noAudio: true },
  input: { mouse: false, touch: false, keyboard: false }, fps: { target: 30, forceSetTimeOut: true }
})
