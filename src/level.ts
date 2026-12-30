export const pieces = {
  sofa:  { name: 'Sofa',       w: 3, h: 1 },
  chair: { name: 'Armchair',   w: 1, h: 1 },
  shelf: { name: 'Bookcase',   w: 1, h: 2 },
  table: { name: 'Table',      w: 2, h: 1 },
  plant: { name: 'Plant',      w: 1, h: 1 },
  lamp:  { name: 'Floor lamp', w: 1, h: 1 },
  rug:   { name: 'Rug',        w: 3, h: 2 },
  chest: { name: 'Dresser',    w: 2, h: 1 },
}
export type Id = keyof typeof pieces
export const ids = Object.keys(pieces) as Id[]
export const side = 6
export const width = 376, height = 328
export type Point = { x: number, y: number }
export type Piece = { id: Id, turned: boolean }
export type Placed = Piece & Point

export function dimensions({ id, turned }: Piece) {
  const { w, h } = pieces[id]
  return turned ? { w: h, h: w } : { w, h }
}

export function project(x: number, y: number) {
  return { x: 188 + (x-y)*28, y: 128 + (x+y)*14 }
}

export function unproject(p: Point) {
  const u = (p.x-188)/56, v = (p.y-128)/28
  return { x: v+u, y: v-u }
}

export function center(p: Placed) {
  const { w, h } = dimensions(p)
  return project(p.x + w/2, p.y + h/2)
}

// Aiming anywhere inside an edge tile slides a wide piece flush with the wall.
export function snap(piece: Piece, pointer: Point): Placed | null {
  const { x, y } = unproject(pointer)
  if (x < 0 || y < 0 || x >= side || y >= side) return null
  const { w, h } = dimensions(piece)
  const anchor = (v: number, span: number) =>
    Math.min(side - span, Math.max(0, Math.round(v-span/2)))
  return { id: piece.id, turned: piece.turned, x: anchor(x, w), y: anchor(y, h) }
}

export function contains(p: Placed, pos: Point) {
  const { w, h } = dimensions(p)
  return pos.x >= p.x && pos.x < p.x+w && pos.y >= p.y && pos.y < p.y+h
}

export function fits(p: Placed, board: Placed[]) {
  const { w, h } = dimensions(p)
  if (!Number.isInteger(p.x) || !Number.isInteger(p.y) ||
      p.x < 0 || p.y < 0 || p.x+w > side || p.y+h > side) return false
  return !board.some(other => {
    // The rug lives on the floor, underneath the solid pieces.
    if (p.id === other.id || p.id === 'rug' || other.id === 'rug') return false
    const d = dimensions(other)
    return p.x < other.x+d.w && p.x+w > other.x && p.y < other.y+d.h && p.y+h > other.y
  })
}

// Painter's order. Rectangles sharing a sight line are separated along at
// least one axis. Visit their rear neighbours first, even for long pieces.
export function backToFront(board: Placed[]) {
  const pending = board.filter(p => p.id !== 'rug')
  const ordered = board.filter(p => p.id === 'rug')
  while (pending.length) {
    const index = pending.findIndex(p => !pending.some(q => {
      const a = dimensions(p), b = dimensions(q)
      return (q.x+b.w <= p.x || q.y+b.h <= p.y) &&
             !(p.x+a.w <= q.x || p.y+a.h <= q.y)
    }))
    ordered.push(...pending.splice(Math.max(0, index), 1))
  }
  return ordered
}
