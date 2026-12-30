// Orthographic cutaway. Wall art is painted in local elevation coordinates
// and projected one column at a time to keep every edge on the pixel grid.
export function room(): HTMLCanvasElement {
  const image = document.createElement('canvas')
  image.width = 376
  image.height = 328
  const ctx = image.getContext('2d')!
  const ink = '#39223a', dark = '#542937', bark = '#834038', clay = '#b95b39'
  const cedar = '#df8247', honey = '#ffb859', gold = '#ffda76', ivory = '#fff2b0'
  let seed = 1938
  function rand(n: number) {
    seed = (seed * 16807) % 2147483647
    return Math.floor(seed / 2147483647 * n)
  }
  function dot(x: number, y: number, color: string, w = 1, h = 1) {
    ctx.fillStyle = color
    ctx.fillRect(Math.floor(x), Math.floor(y), w, h)
  }
  function glow(x: number, y: number, radius: number, color: string) {
    const light = ctx.createRadialGradient(x, y, 0, x, y, radius)
    light.addColorStop(0, color)
    light.addColorStop(1, color.slice(0, 7) + '00')
    ctx.fillStyle = light
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2)
  }
  const slope = (x: number) => Math.floor(Math.abs(187.5 - x) / 2 + 0.5)
  function wall(x: number, y: number, color: string, w = 1, h = 1) {
    for (let i = x; i < x + w; i++) dot(i, y + 18 + slope(i), color, 1, h)
  }
  function strip(x: number, y: number, w: number, colors: string[]) {
    colors.forEach((c, i) => wall(x, y + i, c, w))
  }

  // Paper, dado rail, inset panels and baseboard.
  for (const x of [20, 188]) {
    const lit = x === 188
    wall(x, 0, lit ? '#ffe5a7' : '#f7be81', 168, 110)
    for (let i = 0; i < 12; i++) {
      const px = x + i * 14
      for (let j = 0; j < 5; j++) {
        const u = px + (j % 2 ? 3 : 10), v = 11 + j * 15
        const color = lit ? '#f5cb8599' : '#dc8c5888'
        wall(u - 1, v, color, 3)
        wall(u, v - 2, color, 1, 2)
        wall(u, v + 1, color, 1, 2)
        wall(u, v, ivory)
        wall(u + 6, v, color)
      }
      wall(px, 80, bark, 14, 30)
      wall(px + 1, 82, lit ? '#d57240' : '#b2583d', 13, 23)
      wall(px + 1, 84, lit ? honey : cedar, 1, 18)
      wall(px + 4, 84, bark, 8, 17)
      wall(px + 5, 85, lit ? '#c7693b' : '#a24d39', 7, 16)
      wall(px + 4, 101, lit ? cedar : clay, 9)
      wall(px + 6 + rand(4), 85 + rand(6), '#87343166', 1, 8)
    }
    strip(x, 76, 168, [bark, lit ? gold : honey, cedar, clay, bark, dark, '#712a3080'])
    strip(x, 103, 168, [dark, lit ? honey : cedar, clay, bark, bark, dark, ink])
    for (let i = 0; i < 3; i++)
      wall(x, 0, '#9e433538', 168, [10, 7, 5][i])
    for (let i = 0; i < 2; i++)
      wall(lit ? 188 : 174 + i * 4, 0, '#97403424', 14 - 4 * i, 110)
  }
  wall(184, 0, dark, 8, 110)
  wall(185, 0, bark, 6, 109)
  wall(188, 0, clay, 3, 108)
  wall(190, 0, cedar, 1, 107)

  // The cut edge of the floor has a projecting upper lip and brass fasteners.
  for (let x = 10; x < 366; x++) {
    const y = 295 - slope(x), light = x < 188
    const bands = [ink, dark, ink, light ? honey : cedar, light ? clay : bark,
      dark, ink, light ? cedar : clay, light ? clay : bark, light ? clay : bark,
      light ? '#a64b37' : '#793535', light ? '#9a4536' : '#763435',
      bark, dark, ink, light ? clay : bark, dark, ink, ink]
    bands.forEach((c, k) => dot(x, y + k, c))
    if (rand(3) === 0) dot(x, y + 8 + rand(4), '#60263766')
    if (x % 28 === 4) {
      dot(x, y + 8, dark, 2, 3)
      dot(x, y + 8, light ? honey : cedar)
    }
  }

  // Each room axis spans 168 logical pixels. Sample the wood in plan view.
  const boards = ['#e7874a','#f49851','#faab60','#e58950','#f69f57','#f2a05d']
  const rows = Array.from({length: 14}, () => ({
    joint: rand(59), colors: [0,1,2,3].map(() => boards[rand(boards.length)]),
  }))
  for (let x = 20; x < 356; x++) {
    for (let y = 128 + slope(x); y < 296 - slope(x); y++) {
      const a = y - 128 + Math.floor((x - 187) / 2)
      const b = y - 128 + Math.floor((188 - x) / 2)
      const row = rows[Math.floor(a / 12)]
      const end = (b + row.joint) % 60, edge = a % 12
      dot(x, y, row.colors[Math.floor((b + row.joint) / 60)])
      if (edge === 0 || !end) dot(x, y, '#a14c36')
      else if (edge === 1 || end === 1) dot(x, y, '#ffd381ab')
      else if (edge === 11) dot(x, y, '#a8422f4d')
      else if (end === 3 && (edge === 4 || edge === 9)) dot(x, y, '#ae583c')
      else if (rand(40) === 0) dot(x, y, '#ffe29b69')
      const d = Math.min(a, b)
      if (d < 21) dot(x, y, d < 3 ? '#4d1937a8' : d < 9 ? '#79313c80' : '#81313444')
      // Sunlight and shadows of the muntins fall at a slight angle across the grain.
      const u = b + Math.floor(a / 9)
      if (u > 47 && u < 119 && a > 33 && a < 124) {
        dot(x, y, Math.abs(u - 83) <= 2 || Math.abs(a - 78) < 4 ? '#ffb84344' : '#ffeb8499')
      }
    }
  }
  for (let i = 0; i < 250; i++) {
    const a = rand(14) * 12 + 3 + rand(7), b = 2 + rand(149)
    const w = 1 + rand(10)
    const shade = rand(2) ? '#a340273d' : '#fff18a70'
    for (let j = 0; j < w; j++)
      dot(188 + a - b - j, 128 + (a + b + j) / 2, shade)
  }
  glow(194, 206, 93, '#ffef754d')

  // Panoramic window. The horizon stays flat behind the sloping frame.
  wall(58, 12, '#81343270', 94, 70)
  wall(61, 13, dark, 87, 64)
  wall(63, 15, cedar, 83, 60)
  wall(65, 16, bark, 79, 58)
  for (let x = 67; x < 142; x++) {
    const top = 36 + slope(x), horizon = Math.round(111 + Math.sin(x / 8) * 4)
    for (let y = top; y < top + 54; y++) {
      const sky = ['#a693bf','#ed9eac','#ffa392','#ffc486','#ffdf8a','#fff3b1']
      let color = sky[Math.min(5, Math.max(0, Math.floor((y - 58) / 8)))]
      if ((x - 94) ** 2 + (y - 99) ** 2 < 72) color = '#fffed4'
      if ((y === 88 && x < 92) || (y === 84 && x < 98) || (y === 90 && x > 106)) color = '#fffcb1'
      if (y >= horizon - 6 - Math.max(0, 12 - Math.abs(x - 126))) color = '#df8993'
      if (y >= horizon) color = '#ac7492'
      if (y >= horizon + 6) color = '#72638c'
      dot(x, y, color)
    }
  }
  function fir(x: number, base: number, height: number, color: string) {
    for (let i = 0; i < height; i++) {
      const w = Math.floor((i + i % 4) / 5)
      dot(x - w, base - height + i, color, w * 2 + 1)
    }
  }
  for (let x = 76; x < 116; x += 4) {
    const bottom = 90 + slope(x)
    fir(x, bottom, 5 + rand(9), '#74608a')
    if (x < 100) fir(x, bottom, 11 + rand(11), '#444b76')
  }
  wall(68, 43, dark, 74, 4)
  wall(68, 43, honey, 74)
  wall(68, 44, clay, 74)
  wall(102, 17, dark, 5, 56)
  wall(103, 17, cedar, 3, 55)
  wall(105, 17, honey, 1, 55)
  wall(62, 78, '#56263488', 93, 10)
  strip(60, 73, 95, [bark, gold, honey, honey, honey, gold, cedar, clay, bark, dark])
  for (const x of [70,142]) {
    wall(x,83,dark,5,5)
    wall(x+1,83,clay,3,4)
  }
  glow(100, 103, 42, '#fff7904f')

  // Pleated curtains, gathered with brass cords.
  for (const dir of [-1, 1]) {
    for (let j = 0; j < 58; j++) {
      const pull = Math.min(1, (j / 39) ** 2)
      const width = Math.round(j < 39 ? 25 - 16 * pull : 9 + (j - 39) * 0.53)
      const start = 47 - Math.floor(4 * pull)
      for (let i = 0; i < width; i++) {
        const x = 104 + dir * (start - i)
        const fold = Math.floor(18 * i / width)
        const hem = j > 54 ? Math.floor(Math.cos(fold)) : 0
        let color = ['#194154','#256067','#31807b','#67b69a','#439d8b','#25666c'][fold % 6]
        if (j === 55) color = '#baedb0'
        if (i === 0 || i === width - 1 || j === 57) color = '#25354a'
        wall(x, 13 + j + hem, color)
      }
    }
    strip(dir < 0 ? 59 : 136, 50, 14, [ink, gold, cedar, dark])
    dot(104 + dir * 36, 71 + slope(104 + dir * 36), honey, 2, 7)
  }
  strip(50, 9, 108, [ink, honey, clay, dark])
  for (const x of [49, 157]) {
    dot(x, 25 + slope(x), dark, 5, 6)
    dot(x + 1, 26 + slope(x), honey, 3, 3)
    dot(x + 1, 26 + slope(x), ivory)
  }

  // A miniature landscape in a carved frame.
  wall(244, 22, '#9d4e4b66', 54, 43)
  wall(242, 19, dark, 54, 43)
  wall(243, 20, honey, 51, 40)
  wall(244, 21, clay, 50, 39)
  wall(246, 22, bark, 47, 36)
  wall(247, 23, ivory, 45, 34)
  for (let x = 249; x <= 289; x++) {
    for (let y = 25; y < 55; y++) {
      const range = y + Math.floor((x - 269) * 0.25)
      const peak = Math.min(37 + Math.abs(x - 250) / 2, 34 + Math.abs(x - 273) / 2)
      let color = range < 28 ? '#8075ae' : range < 33 ? '#de8391' : '#ffc87b'
      if ((x - 263) ** 2 + (range - 34) ** 2 < 16) color = ivory
      if (range >= peak) color = x < 272 && range < 39 ? '#fff1aa' : '#9372a0'
      if (range >= peak + 4) color = '#62527c'
      if (range >= 45) color = x < 267 && rand(3) ? '#f38783' : '#887a9c'
      if (y > 52 - Math.abs(x - 265) / 2 + rand(4)) color = '#364660'
      wall(x, y, color)
    }
  }

  // Lantern and warm pool of light.
  const lx = 217, ly = 73
  glow(lx, ly, 32, '#ffff8188')
  dot(lx - 4, ly - 16, ink, 7, 29)
  dot(lx - 3, ly - 15, bark, 5, 27)
  dot(lx - 2, ly - 19, ink, 4, 9)
  for (let i = 0; i < 6; i++) dot(lx - 3 - i, ly - 14 + i, ink, 6 + 2 * i)
  dot(lx - 9, ly - 9, ink, 18, 3)
  dot(lx - 8, ly - 8, cedar, 16)
  dot(lx - 7, ly - 6, ink, 14, 14)
  dot(lx - 5, ly - 6, honey, 10, 13)
  dot(lx - 5, ly - 4, '#fff68a', 10, 9)
  dot(lx - 4, ly - 3, '#ffffd5', 8, 6)
  dot(lx + 2, ly - 6, clay, 1, 13)
  dot(lx - 8, ly + 7, ink, 16, 3)
  dot(lx - 6, ly + 7, cedar, 12)
  dot(lx - 1, ly + 11, honey, 2, 1)
  glow(lx, ly, 17, '#ffb50066')

  // Beam caps, posts, top fascia and visible end grain.
  for (let x = 10; x < 366; x++) {
    const y = 18 + slope(x), light = x < 188
    dot(x, y - 11, ink, 1, 18)
    dot(x, y - 9, light ? cedar : honey, 1, 8)
    if (rand(3)) dot(x, y - 7 + rand(5), light ? clay : cedar)
    dot(x, y - 2, light ? honey : gold)
    dot(x, y, light ? clay : cedar, 1, 5)
    dot(x, y + 1, light ? bark : clay, 1, 3)
  }
  for (const dir of [-1, 1]) {
    const x = dir < 0 ? 10 : 356
    const post = dir < 0 ? 20 : 350
    dot(x, 96, ink, 10, 122)
    dot(x + 2, 99, dir < 0 ? clay : bark, 6, 117)
    dot(x + 3, 100, dir < 0 ? cedar : clay, 1, 114)
    for (let i = 0; i < 7; i++)
      dot(x + 4 + rand(3), 101 + rand(90), '#54293788', 1, 4 + rand(16))
    for (let i = 0; i < 6; i++) {
      const u = post + i
      dot(u, 18 + slope(u), i === (dir < 0 ? 5 : 0) ? dark : dir < 0 ? bark : clay, 1, 110)
      if (i === 1) dot(u, 18 + slope(u), dir < 0 ? clay : honey, 1, 108)
    }
    for (const v of [106, 192, 204]) {
      dot(x, v, ink, 10, 7)
      dot(x + 1, v + 1, cedar, 8)
      dot(x + 1, v + 2, bark, 8, 3)
      dot(x + 4, v + 2, dark, 3, 3)
      dot(x + 4, v + 2, honey, 2, 2)
      dot(x + 4, v + 2, ivory)
      strip(post, v - 102, 6, [dark, clay, bark, bark, dark, dark, ink])
    }
  }

  // Hanging ivy and a small windowsill herb pot.
  function leaves(x: number, y: number, count: number) {
    dot(x,y,'#2d523e',1,count*4)
    for (let i = 0; i < count; i++) {
      const dx = x - 3 + rand(6), dy = y + 4 * i
      const light = rand(2)
      dot(Math.min(dx,x), dy + 1, '#324435', Math.abs(dx-x)+1, 1)
      const u = dx + (i % 2 ? -5 : 0)
      dot(u, dy, '#24473d', 6, 4)
      dot(u + 1, dy + 3, '#24473d', 4, 2)
      dot(u + 1, dy, light ? '#5d993b' : '#37815a', 4, 3)
      dot(u + 2, dy + 3, light ? '#59993b' : '#196046', 2)
      dot(u + 1, dy, light ? '#c1d959' : '#85b33d', 3)
    }
  }
  function pot(x: number, y: number, r: number) {
    dot(x - r, y, dark, 2 * r, r + 1)
    dot(x - r + 1, y + 1, clay, 2 * r - 2, r - 1)
    dot(x - r + 2, y + 1, cedar, 3, r - 1)
    dot(x - r - 1, y, dark, 2 * r + 2, 4)
    dot(x - r, y + 1, honey, 2 * r, 2)
  }
  leaves(87, 125, 3)
  leaves(82, 129, 2)
  pot(85, 138, 6)
  dot(82, 129, '#bd3f45', 4, 3)
  dot(83, 128, honey, 2, 2)
  dot(88, 125, '#ff7154', 3, 3)
  dot(89, 124, gold, 2, 2)
  for (let i = 0; i < 28; i++) {
    for (const dir of [-1,1]) dot(325 + dir * i / 3, 85 + i, bark)
  }
  pot(325, 111, 12)
  for (let i = 0; i < 7; i++) leaves(312 + i * 4, 103 + rand(4), [7,10,2,1,1,2,7][i])

  // Dust catches the evening light spilling in from the window.
  for (let y = 90; y < 224; y++) {
    const start = 85 + Math.max(0, y - 132) * 0.6
    const end = 133 + (y - 90) * 1.05
    const fade = Math.max(0, Math.min(1, (224 - y) / 80, (y - 90) / 45))
    ctx.globalAlpha = 0.12 * fade
    dot(start, y, '#fff68a', Math.round((end - start) * 0.39))
    dot(start + (end - start) * 0.46, y, '#fff68a', Math.round((end - start) * 0.54))
  }
  ctx.globalAlpha = 1
  for (let i = 0; i < 32; i++) {
    const y = 116 + rand(102)
    const x = 95 + (y - 116) * 0.8 + rand(55)
    dot(x, y, ivory)
    if(i % 7 === 0) {
      dot(x-1,y,'#fff9c5ac',3)
      dot(x,y-2,'#fff9c5ac',1,5)
    }
  }
  return image
}
