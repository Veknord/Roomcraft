type Surface = CanvasRenderingContext2D
type Spark = { x: number, y: number, phase: number, size: number }

function surface(w: number, h: number): Surface {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c.getContext('2d', { willReadFrequently: true })!
}

function randomSequence(seed: number) {
  return () => {
    seed = Math.imul(1664525, seed) + 1013904223 >>> 0
    return seed / 4294967296
  }
}

// The underside catches the last sunlight. Build a stepped silhouette from
// offset banks of billows and leave gaps under it for long, thin wisps.
function cloud(ctx: Surface, x: number, y: number, width: number, height: number,
               flip: number, tint: string[], rand: () => number) {
  const puffs = Array.from({ length: 19 }, (_, i) => {
    const center = i / 21 + rand() * .07
    return {
      center, radius: .05 + rand() * .18,
      height: (.32 + rand() * .78) * (1 - center ** 1.32)
    }
  })
  for (let i = 0; i < width; i++) {
    const t = i / width
    const px = x + flip * i
    let edge = 0
    for (const p of puffs) {
      const dx = (t - p.center) / p.radius
      if (Math.abs(dx) < 1) {
        edge = Math.max(edge, p.height * Math.sqrt(1 - dx * dx))
      }
    }
    const ripple = Math.sin(i / 5) * .45 + Math.sin(i / 2.9) * .25
    const end = Math.round(y + (1 - t) * (1.7 * Math.sin(i / 6) + Math.sin(i / 18)))
    const extent = Math.round(height * edge + ripple * .55)
    const cut = Math.round(extent * .62 + 1.5 * Math.sin(i / 8) + ripple)
    const bright = Math.round(extent * .23 + Math.sin(i / 9) * 1.6)
    if (extent > 0) {
      ctx.fillStyle = tint[0]
      ctx.fillRect(px, end - extent, 1, extent)
      ctx.fillStyle = tint[1]
      ctx.fillRect(px, end - cut, 1, Math.max(0, cut))
      ctx.fillStyle = tint[2]
      ctx.fillRect(px, end - bright, 1, Math.max(1, bright))
    }
  }
  for (let k = 0; k < 24; k++) {
    const u = rand()
    ctx.fillStyle = tint[k % 3]
    ctx.fillRect(x + flip * Math.round(width * u), y + Math.round((rand() - .45) * 10),
      flip * Math.round((.03 + rand() ** 2 * .31) * width), k % 5 === 0 ? 2 : 1)
  }
}

function heavens(w: number, h: number) {
  const ctx = surface(w, h)
  const rand = randomSequence(513)
  const sky = ctx.createLinearGradient(0, 0, 0, h)
  for (const [stop, hex] of [
    [0, '#4b4d91'], [.16, '#776ab3'], [.29, '#a98bcd'], [.42, '#e2a8c6'],
    [.54, '#ffc1ab'], [.65, '#ffdcaf'], [.81, '#efacac']
  ] as const) sky.addColorStop(stop, hex)
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, w, h)
  for (let y = 0; y < .67 * h; y += 4) {
    ctx.fillStyle = '#35276104'
    ctx.fillRect(0, y, w, 2)
  }
  const low = ['#e893af', '#ffa79f', '#ffcf9f']
  const high = ['#bd8ecd', '#db9ac8', '#ffb9bc']
  const middle = ['#d58cb8', '#f59fb8', '#ffc2a9']
  const s = Math.min(1, w / 480)
  for (const [side, level, length, size, colors] of [
    [1, .335, 132, 31, high], [-1, .25, 99, 13, high],
    [1, .44, 83, 12, middle], [-1, .45, 122, 39, middle],
    [1, .53, 185, 20, low], [-1, .57, 151, 14, low],
    [1, .62, 87, 11, low], [-1, .63, 107, 9, low]
  ] as const) {
    cloud(ctx, side > 0 ? 0 : w - 1, Math.round(h * level), Math.round(s * length),
      s * size, side, colors, rand)
  }
  for (let i = 0; i < 44; i++) {
    const t = .26 + rand() * .39
    ctx.fillStyle = t < .45 ? '#ffcaca85' : '#ffe0b282'
    ctx.fillRect(Math.floor(rand() * w), Math.round(t * h), Math.round(2 + rand() ** 3 * 30), 1)
  }
  return ctx.canvas
}

// Each branch fans out into several shorter branches with uneven tips.
function fir(ctx: Surface, x: number, y: number, height: number,
             color: string, light: string, rand: () => number) {
  const width = height * (.16 + rand() * .125)
  const trunk = Math.max(1, Math.round(height * .032))
  const top = y - height
  ctx.fillStyle = color
  ctx.fillRect(x, top, 1, height + 1)
  ctx.fillRect(x - (trunk >> 1), top + (height >> 2), trunk, height + 1 - (height >> 2))
  for (const dir of [-1, 1]) {
    let v = 1
    while (v < height * .92) {
      const spread = Math.max(1, Math.round(width * (v / height) ** .63 * (.6 + .5 * rand())))
      const spacing = 1 + Math.floor((.036 + rand() * .09) * Math.min(height, v + height * .32))
      for (let dx = 0; dx <= spread; dx++) {
        const px = x + dx * dir
        const reach = dx / spread
        const py = top + Math.round(v + dx * .65 + Math.sin(2.8 * reach) * spread * .19 + rand())
        const needles = Math.max(1, Math.round((1 - reach) * spacing * 1.8 + rand() * spread * .35))
        ctx.fillStyle = color
        ctx.fillRect(px, py, 1, needles)
        if (rand() < .14 || (dir > 0 && reach > .54 && rand() < .41)) {
          ctx.fillStyle = light
          ctx.fillRect(px, py, 1, Math.min(needles, 1 + (spread >> 3)))
        }
      }
      v += spacing
    }
  }
}

// Each cached plane overscans slightly for the pointer parallax.
function ridge(w: number, h: number, layer: number) {
  const ctx = surface(w, h)
  const rand = randomSequence(144 + layer * 79)
  const [ink, mist, edge] = [
    ['#c687ad','#fcb1a8','#d995ad'], ['#a372ab','#e399ac','#b17fb0'],
    ['#765999','#bb83b0','#8c68a5'], ['#554680','#8c679b','#64528c'],
    ['#382f65','#544080','#493a75'], ['#241f4b','#201a46','#352859']
  ][layer]
  const gradient = ctx.createLinearGradient(0, h * (.56 + .052 * layer), 0, h * (.76 + .053 * layer))
  gradient.addColorStop(0, ink)
  gradient.addColorStop(1, mist)
  const profile: number[] = []
  const phase = layer * 4.52
  let grain = 0
  for (let x = 0; x < w; x++) {
    const u = x / w
    const fall = Math.abs(u * 2 - 1)
    grain = grain * .87 + (rand() - .5) * 1.7
    const wave = Math.sin(u * 13 + phase) * 9 + Math.cos(u * 23 + phase) * 3 +
      Math.sin(x / 8 + phase) * 1.6 + Math.cos(x / 4) * .55
    const slope = layer >= 3 ? fall ** 2 * (20 + layer * 2) : fall * 18
    const y = Math.round(h * (.671 + layer * .068) - slope + wave + grain)
    profile.push(y)
    ctx.fillStyle = gradient
    ctx.fillRect(x, y, 1, h - y)
    if (layer < 2 && profile[x - 12] < y) {
      ctx.fillStyle = edge
      ctx.fillRect(x, y, 1, Math.min(3, y - profile[x - 12]))
    }
  }
  if (layer >= 2) {
    const base = [0, 0, 4, 10, 21, 33][layer]
    for (let x = 0; x < w; x += 1 + Math.floor(rand() * .21 * base)) {
      const t = Math.abs(x * 2 / w - 1)
      const ht = Math.round(base * (.55 + .72 * rand()) * (.73 + t * t * .46))
      fir(ctx, x, profile[x], ht, ink, edge, rand)
    }
    if (layer > 3) {
      for (const u of [.035, .09, .93, .983]) {
        const x = Math.round(u * w)
        fir(ctx, x, profile[x], Math.round((.145 + .11 * rand()) * h), ink, edge, rand)
      }
    }
  }
  if (layer === 5) {
    for (let x = 0; x < w; x++) {
      const t = Math.abs(x * 2 / w - 1)
      const y = Math.round(h + 9 - 39 * t ** 5 + 2 * Math.sin(x / 8) + (rand() - .5) * 3)
      if (y > h + 8) continue
      ctx.fillStyle = '#211b45'
      ctx.fillRect(x, y, 1, h - y)
      for (let j = 0; j < 3; j++) {
        const dir = rand() > .5 ? 1 : -1
        const reach = 2 + rand() * 6
        const base = y + Math.floor(rand() * 32)
        ctx.fillStyle = ['#372455','#472e62','#5d3c71','#664072'][Math.floor(rand() * 4)]
        for (let i = 0; i < reach; i++) {
          ctx.fillRect(x + Math.round(i * dir * .54), base - i, i < reach * .6 ? 2 : 1, 1)
        }
        if (rand() < .067) {
          const cx = x + Math.round(reach * dir * .54)
          const cy = base - Math.round(reach)
          ctx.fillStyle = rand() < .5 ? '#ce7288' : '#9a69a6'
          ctx.fillRect(cx - 1, cy, 3, 1)
          ctx.fillRect(cx, cy - 1, 1, 3)
          ctx.fillStyle = '#ffc386'
          ctx.fillRect(cx, cy, 1, 1)
        }
      }
    }
  }
  return ctx.canvas
}

function spark(radius: number, gold: boolean) {
  const x = radius + 3, y = x
  const ctx = surface(x * 2 + 1, y * 2 + 1)
  const glow = ctx.createRadialGradient(x, y, 0, x, y, radius + 3)
  glow.addColorStop(0, gold ? '#ffb53fb0' : '#fff1be6a')
  glow.addColorStop(1, '#ffddab00')
  ctx.fillStyle = glow
  ctx.fillRect(x - radius - 3, y - radius - 3, 2 * radius + 6, 2 * radius + 6)
  ctx.fillStyle = gold ? '#ffdd76' : '#fff4cc'
  ctx.fillRect(x, y - radius, 1, 2 * radius + 1)
  ctx.fillRect(x - radius, y, 2 * radius + 1, 1)
  return ctx.canvas
}

export function startSky(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext('2d', { alpha: false })!
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  const twinkles = [0, 1, 2].map(r => spark(r, false))
  const fireflies = [0, 1, 2].map(r => spark(r, true))
  let stars: Spark[] = [], bugs: Spark[] = []
  let sky: HTMLCanvasElement, hills: HTMLCanvasElement[]
  let last = 0, offset = 0, target = 0
  function render(now: number) {
    const time = now / 1000
    ctx.drawImage(sky, 0, 0)
    for (const s of stars) {
      ctx.globalAlpha = .67 + .33 * Math.sin(time * 1.5 + s.phase)
      if (s.size) ctx.drawImage(twinkles[s.size], s.x - s.size - 3, s.y - s.size - 3)
      else {
        ctx.fillStyle = '#fff6dbbc'
        ctx.fillRect(s.x, s.y, 1, 1)
      }
    }
    ctx.globalAlpha = 1
    offset += (target - offset) * .055
    hills.forEach((plane, i) => ctx.drawImage(plane, Math.round(offset * (i + 1)) - 8, 0))
    for (const b of bugs) {
      ctx.globalAlpha = .53 + .46 * Math.sin(time * 1.8 + b.phase)
      ctx.drawImage(fireflies[b.size],
        b.x - b.size - 3 + Math.round(5 * Math.cos(time * .43 + b.phase)),
        b.y - b.size - 3 + Math.round(3 * Math.sin(time * .75 + b.phase)))
    }
    ctx.globalAlpha = 1
  }
  function resize() {
    const rand = randomSequence(1042)
    const h = canvas.height = 340
    const w = canvas.width = Math.min(1440, Math.max(1, Math.round(h * innerWidth / Math.max(1, innerHeight))))
    const sparks = (count: number, base: number, span: number): Spark[] =>
      Array.from({ length: count }, () => ({
        x: Math.floor(w * rand()), y: Math.floor(h * (base + rand() * span)),
        phase: rand() * Math.PI * 2, size: rand() < .09 ? 1 + Math.floor(rand() * 2) : 0
      }))
    stars = sparks(w * .185, .015, .35)
    bugs = sparks(w * .08, .73, .26)
    sky = heavens(w, h)
    hills = Array.from({ length: 6 }, (_, i) => ridge(w + 16, h, i))
    render(0)
  }
  function frame(now: number) {
    if (reduced.matches || !canvas.isConnected) return
    if (now - last > 50) {
      render(now)
      last = now
    }
    requestAnimationFrame(frame)
  }
  resize()
  let resizeTimer = 0
  window.addEventListener('resize', () => {
    window.clearTimeout(resizeTimer)
    resizeTimer = window.setTimeout(resize, 90)
  })
  window.addEventListener('pointermove', e => { target = 1 - 2 * e.clientX / innerWidth })
  reduced.addEventListener('change', () => { if (!reduced.matches) requestAnimationFrame(frame) })
  requestAnimationFrame(frame)
}
