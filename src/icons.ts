// The same pixel grid is used for the HUD at every screen density.
const palette: Record<string, string> = {
  x:'#3d2340', b:'#713743', d:'#a84d3e', r:'#d85639', t:'#ff9051', s:'#ffcd78',
  w:'#fff4c4', y:'#ffe08c', k:'#552e38', a:'#bd7144', m:'#693746',
  g:'#32605a', h:'#44905d', l:'#a2c65d', f:'#ffeab1', p:'#8d4451',
}

const patterns = {
  sound: [
    '................',
    '................',
    '.......kk...k...',
    '......kkk....k..',
    '.....kkkk.k..kk.',
    '..kkkkkkk..k..k.',
    '.kkkkkkkk..kk.k.',
    '.kkkkkkkk..kk.k.',
    '.kkkkkkkk..kk.k.',
    '.kkkkkkkk..k..k.',
    '..kkkkkkk.k..kk.',
    '.....kkkk....k..',
    '......kkk...k...',
    '.......kk.......',
    '................',
    '................'
  ],
  mute: [
    '................',
    '................',
    '.......kk.......',
    '......kkk.......',
    '.....kkkk.......',
    '..kkkkkkk.k...k.',
    '.kkkkkkkk.kk.kk.',
    '.kkkkkkkk..kkk..',
    '.kkkkkkkk..kkk..',
    '.kkkkkkkk.kk.kk.',
    '..kkkkkkk.k...k.',
    '.....kkkk.......',
    '......kkk.......',
    '.......kk.......',
    '................',
    '................'
  ],
  reset: [
    '................',
    '................',
    '..k...kkkkk.....',
    '..kk.kkkkkkk....',
    '..kkkk....kkk...',
    '..kkk......kkk..',
    '..kkkk......kk..',
    '..kkkkk.....kk..',
    '............kk..',
    '............kk..',
    '..kk.......kkk..',
    '...kk.....kkk...',
    '....kkkkkkkk....',
    '......kkkk......',
    '................',
    '................'
  ],
  help: [
    '................',
    '................',
    '.....kkkkkk.....',
    '....kkkkkkkk....',
    '...kkk....kkk...',
    '...kkk....kkk...',
    '..........kkk...',
    '........kkkk....',
    '.......kkk......',
    '.......kk.......',
    '................',
    '.......kk.......',
    '.......kk.......',
    '................',
    '................',
    '................'
  ],
  hand: [
    '....xx..........',
    '...xffx.........',
    '...xwwx.........',
    '...xwwxxx.......',
    '...xwwxwwxxx....',
    '...xwwxwwxwwxx..',
    '...xwwwwwxwwxwx.',
    '.xxxwwwwwwwwwwx.',
    'xwwxwwwwwwwwwwx.',
    'xwwwwwwwwwwwwyx.',
    '.xywwwwwwwwwwyx.',
    '..xywwwwwwwwyx..',
    '...xyywwwwyyx...',
    '....xxxxxxxx....',
    '....xssssssx....',
    '....xxxxxxxx....'
  ],
  check: [
    '................',
    '................',
    '............xx..',
    '...........xllx.',
    '..........xlwhx.',
    '.........xlwhgx.',
    '........xlwhgx..',
    '..xx...xlwhgx...',
    '.xllx.xlwhgx....',
    '.xhwllwwhgx.....',
    '..xhhwwhgx......',
    '...xhhhgx.......',
    '....xggx........',
    '.....xx.........',
    '................',
    '................'
  ],
  house: [
    '....................................',
    '................xx..................',
    '...............xssx....xxxxx........',
    '..............xsttsx..xtttttx.......',
    '.............xstrrtsx.xbbbbbx.......',
    '............xstrrrrtsx.xaaax........',
    '...........xstrrttrrtsxxaaax........',
    '..........xsttrrrrrrrttxaaax........',
    '.........xsttrrdrrrdrrttxaax........',
    '........xsttrrdrtttrrrrttxax........',
    '.......xsttrrdrrbbbbdrrrttxx........',
    '......xsttrrdrrbbyybbdrrrttx........',
    '.....xsttrrdrrbbywsybbdrrrttx.......',
    '....xsttrrdrrbbyywwyybbdrrrttx......',
    '...xsttrrdrrbbyyawwayybbdrrrttx.....',
    '..xsttrrdrrbbsssawwasssbbdrrrttx....',
    '.xsttrrddrbbssssssssssssbbdrrrttx...',
    'xstrrrddrbbffffffffffyyfybbdrrrttx..',
    'xdddddddbbfffffffffffffyyybddddddx..',
    '.xxxxxxabffbbbbbffbbbbbyyybxxxxxx...',
    '....xgyabffbwywbffbtttbyyybax.......',
    '...xghhabffbbybbffbartbyyybax.xx....',
    '..xglhhgbffbyyybffbabtbyyybaxxglx...',
    '.xglhhghgffbbbbbffbatwbyyyblxglhlx..',
    '.xhhglhhgsaaaaaaasbattbssblhhghhhgx.',
    'xglhhlghhgbbbbbbbbbaaabbbghlhhglhgx.',
    'xhhggghgggbsssssssyyyyssgghhggghggx.',
    '.xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx..'
  ]
}

export function paint(canvas: HTMLCanvasElement, name: keyof typeof patterns) {
  const pattern = patterns[name]
  canvas.width = pattern[0].length
  canvas.height = pattern.length
  const ctx = canvas.getContext('2d')!
  pattern.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === '.') return
    ctx.fillStyle = palette[ch]
    ctx.fillRect(x,y,1,1)
  }))
}

export function icons() {
  const home = document.querySelector<HTMLCanvasElement>('#house')!
  paint(home, 'house')
  const icon = document.createElement('link')
  icon.rel = 'icon'
  icon.href = home.toDataURL()
  document.head.append(icon)
  document.querySelectorAll<HTMLCanvasElement>('[data-icon]').forEach(canvas =>
    paint(canvas, canvas.dataset.icon as keyof typeof patterns))
}
