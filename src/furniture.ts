// Art units are single pixels. A tile is 28 units on each axis before projection.
type XY = [number, number];
type Colors = [string, string, string, string]; // side, front, top, glint
const ink = '#412337', line = '#71373b', light = '#fff6bd', gold = '#ffcb63';
const oak: Colors = ['#91433a', '#bf623b', '#e49752', '#ffd688'];
const walnut: Colors = ['#67313a', '#8e4134', '#b46039', '#e99250'];
const red: Colors = ['#a2334c', '#da4b54', '#fa7865', '#ffb183'];
const teal: Colors = ['#245062', '#258184', '#52bba9', '#b6e5bb'];

export function furniture(id: string): HTMLCanvasElement {
  const sprite = document.createElement('canvas');
  sprite.width = 240;
  sprite.height = 208;
  const g = sprite.getContext('2d', { willReadFrequently: true })!;
  g.translate(120, 140);
  const pos = (u: number, v: number, z = 0): XY => [u - v, (u + v) / 2 - z];
  function rect(color: string, x: number, y: number, w = 1, h = 1) {
    g.fillStyle = color;
    g.fillRect(Math.round(x), Math.round(y), w, h);
  }
  function stroke(color: string, ...points: XY[]) {
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i-1], dx = points[i][0] - x, dy = points[i][1] - y;
      const n = Math.ceil(Math.max(1, Math.abs(dx), Math.abs(dy)));
      for (let k = 0; k <= n; k++) rect(color, x + dx*k/n, y + dy*k/n);
    }
  }
  function polygon(fill: string, ...verts: XY[]) {
    const ys = verts.map(p => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y < Math.max(...ys); y++) {
      const xs: number[] = [];
      let [a,b] = verts[verts.length - 1];
      for (const [c,d] of verts) {
        if ((b <= y) !== (d <= y)) xs.push(Math.ceil(a + (y-b) * (c-a) / (d-b)));
        a = c;
        b = d;
      }
      xs.sort((a,b) => a-b);
      for (let i = 0; i < xs.length; i += 2) rect(fill, xs[i], y, xs[i+1] - xs[i]);
    }
    stroke(fill, ...verts, verts[0]);
  }
  function oval(fill: string, x: number, y: number, w: number, h: number) {
    for (let j = -h; j <= h; j++) {
      const n = Math.round(w * Math.sqrt(1 - (j/(h+0.25))**2));
      rect(fill, x-n, y+j, 2*n+1);
    }
  }

  // Bevelled prism with one sunlit edge and a darker return.
  function box(u: number, v: number, z: number, w: number, d: number, h: number,
               [side,face,top,edge]: Colors, bevel = 0) {
    const r = u+w, f = v+d, t = z+h, b = bevel;
    const ring = (a: number) => [
      pos(u, v+b, a), pos(u+b,v,a), pos(r-b,v,a), pos(r,v+b,a),
      pos(r,f-b,a), pos(r-b,f,a), pos(u+b,f,a), pos(u,f-b,a)
    ];
    const base = ring(z), lid = ring(t);
    for (let i = 3; i <= 6; i++)
      polygon(i < 5 ? side : face, lid[i], lid[i+1], base[i+1], base[i]);
    stroke(ink, ...base.slice(3));
    polygon(top, ...lid);
    stroke(edge, ...lid.slice(4));
    stroke(side, ...lid.slice(0,4));
    stroke(side, lid[7], lid[0]);
  }

  function feet(w: number, d: number) {
    for (const [x,y] of [[-w,d],[w,-d],[w,d]]) {
      const [a,b] = pos(x,y);
      rect(ink,a-2,b-8,5,9);
      rect('#af5538',a-1,b-8,2,8);
      rect('#ed9552',a-1,b-2,2);
    }
  }

  // Soft throw pillow with a tiny embroidered diamond.
  function pillow(x: number, y: number, tint: Colors) {
    const [shade, mid, pop, seam] = tint;
    polygon(shade,[x-9,y-14],[x-3,y-14],[x+7,y-10],[x+8,y+3],[x+4,y+6],[x-7,y+1]);
    polygon(mid,[x-8,y-13],[x+4,y-8],[x+6,y+4],[x-6,y]);
    polygon(pop,[x-7,y-12],[x+3,y-8],[x+3,y+1],[x-6,y-2]);
    stroke(seam,[x-7,y-12],[x+3,y-8]);
    stroke(mid,[x-5,y-6],[x-2,y-8],[x+1,y-4],[x-1,y-2],[x-5,y-6]);
    rect(seam,x-2,y-6,2,2);
  }

  if (id === 'sofa' || id === 'chair') {
    const sofa = id === 'sofa', w = sofa ? 41 : 15, cloth = sofa ? red : teal;
    const piping = sofa ? '#85283e' : '#203e52';
    const [dark,mid,top,edge] = cloth;
    const seats = sofa ? 3 : 1, span = (w-5)*2/seats;
    feet(w-5,10);
    box(-w,-14,4,w*2,28,8,cloth,2);
    stroke(dark,pos(-w+2,14,6),pos(w-2,14,6));
    stroke(top,pos(-w+2,14,8),pos(w-2,14,8));
    box(-w,-15,10,2*w,7,23,cloth,3);
    for (let i = 0; i < seats; i++) {
      const x = -w+5+i*span;
      box(x,-13,14,span-1,9,21,cloth,3);
      stroke(piping,pos(x,-7,15),pos(x,-7,34));
      stroke(top,pos(x+3,-4,32),pos(x+span-4,-4,32));
      for (const off of [6,span-6]) {
        const [a,b] = pos(x+off,-4,25);
        rect(dark,a-1,b-1,3,2);
        rect(top,a,b+1,2);
        stroke(dark,[a-1,b],[a-2,b-2]);
        rect(top,a+2,b-2);
      }
      box(x,-4,10,span-1,18,6,cloth,3);
      stroke(mid,pos(x+2,12,16),pos(x+span-4,12,16));
      stroke(edge,pos(x+3,11,16),pos(x+span-5,11,16));
    }
    for (const x of [-w, w-7]) {
      if (x > 0) {
        pillow(...pos(sofa ? 15-w : 0,1,18),['#b65832','#e88831','#ffc651',light]);
        if (sofa) pillow(...pos(w-15,2,17),['#a75b50','#ffbd86','#ffe1a3','#fffbd6']);
      }
      box(x,-10,7,7,23,13,cloth,2);
      box(x-1,-10,17,9,24,6,cloth,3);
      stroke(edge,pos(x+1,-7,23),pos(x+1,11,23));
      const [a,b] = pos(x+3,14,19);
      oval(piping,a,b,5,6);
      oval(mid,a,b,4,5);
      oval(top,a-1,b-1,3,3);
      rect(edge,a-2,b-4,3);
      rect(edge,a-3,b-3,1,3);
      rect(dark,a,b,2,2);
      stroke(dark,[a-2,b+6],[a-2,b+10]);
    }
    stroke(mid,pos(w,-13,26),pos(w,-13,14));
    stroke(piping,pos(w,0,12),pos(w,11,12));
  }

  if (id === 'shelf') {
    box(-10,-25,2,19,50,68,walnut);
    for (const v of [-24,21]) box(-10,v,0,20,3,7,walnut);
    box(-11,-27,1,24,54,4,walnut);
    for (let n = 0; n < 4; n++) {
      const z = 5+n*16;
      box(9,-24,z,1,48,15,[ink,ink,ink,ink]);
      box(1,-24,z-2,11,48,2,oak);
      const spines = ['#438182','#e69732','#be4951','#46617b','#e6b76a','#7f4080','#6c9d6d'];
      let v = -21;
      for (let i = 0; v < 19; i++) {
        const k = n*71 + i*47 + Math.floor(i*i/4);
        const width = 3 + k%3, height = 9+k%5;
        if ((n === 1 && v > 3) || (n === 3 && v < -10)) {
          for (let j=0; j<3; j++) {
            box(2,v+j%2,z+j*3,9,13,3,[spines[n+j],ink,'#dda26a','#f7dc9b']);
            stroke('#f6d79a',pos(11,v+2,z+j*3+1),pos(11,v+11,z+j*3+1));
          }
          v+=16;
          continue;
        }
        const col = spines[(k+n)%spines.length];
        box(4,v,z,7,width-1,height,[col,ink,'#f8c785',ink]);
        const [a,b] = pos(11,v+width-2,z+height);
        rect(gold,a,b+2,width-1);
        rect('#ffd887',a,b+height-2,width-1);
        stroke(ink,pos(11,v,z),pos(11,v,z+height-1));
        v += width;
      }
    }
    for (const v of [-26,23]) {
      box(v>0 ? -10 : 10,v,3,v>0 ? 22 : 2,3,68,oak);
      stroke('#ec9655',pos(12,v+2,5),pos(12,v+2,69));
    }
    for (const u of [-8,-2,5]) stroke(line,pos(u,26,6),pos(u,26,68));
    box(-11,-27,68,24,54,3,walnut);
    box(-12,-27,71,26,54,3,oak);
    for (let i=0; i<3; i++) box(-5,6+i%2,74+i*3,12,15,3,[line, i === 1 ? '#347173' : '#b23f4c',i === 2 ? '#4e9a80':'#f2cd88',light]);
    const [x,y] = pos(1,-14,74);
    oval(ink,x,y,6,2);
    rect('#e59146',x-6,y-8,12,8);
    rect('#a2462c',x+2,y-8,4,8);
    rect(gold,x-5,y-8,2,7);
    rect('#ffb95a',x-7,y-9,14,3);
    for (const [a,b] of [[0,-18],[-7,-14],[6,-13],[-2,-10],[2,-14],[9,-11],[11,-6],[13,-1],[12,4],[9,9]]) {
      oval('#254839',x+a,y+b,4,4);
      oval('#589441',x+a-1,y+b-1,3,2);
      rect('#b9d354',x+a-2,y+b-3,3,2);
    }
  }

  if (id === 'table') {
    feet(21,8);
    box(-24,-10,5,48,20,6,walnut,1);
    box(-26,-12,10,52,24,4,oak,3);
    for (const y of [-5,3]) stroke('#c16b40',pos(-25,y,14),pos(25,y,14));
    for (let i=0; i<9; i++) {
      const x = (i*37)%38-20, y = (i*3)%17-9;
      stroke(i%2 ? '#ffc06a' : '#ca7741',pos(x,y,14),pos(x+5,y,14));
    }
    box(-19,-6,14,15,11,4,[line,'#c5523c','#ce4254','#fdefab']);
    box(-17,-8,18,15,11,3,[ink,'#247067','#3b9891','#ffe9b7']);
    stroke(gold,pos(-14,-4,21),pos(-6,-4,21));
    stroke(gold,pos(-14,-2,21),pos(-8,-2,21));
    const [a,b] = pos(11,3,14);
    oval(line,a,b,7,3);
    oval(light,a,b-1,6,2);
    oval('#e29560',a+4,b-6,3,3);
    oval('#fff1aa',a+4,b-6,2,2);
    oval(line,a+4,b-6,1,1);
    rect('#edac6a',a-4,b-8,9,7);
    rect('#fff4c2',a-4,b-8,6,6);
    oval('#fffed4',a,b-8,4,2);
    oval(line,a,b-8,3,1);
  }

  if (id === 'chest') {
    feet(21,8);
    box(-24,-10,4,48,20,31,walnut);
    box(-25,-11,4,50,22,3,oak);
    for (let i=0; i<3; i++) {
      const z = 7+9*i;
      box(-22,10,z,44,2,8,oak);
      stroke(walnut[0],pos(-21,12,z+1),pos(21,12,z+1));
      for (const u of [-12,12]) {
        const [x,y] = pos(u,12,z+4);
        oval(ink,x,y,3,2);
        rect('#b35c21',x-2,y-2,5,4);
        rect(gold,x-2,y-2,4,2);
        rect(light,x-2,y-2,2);
      }
    }
    box(24,-7,9,1,14,22,walnut);
    stroke('#ba6137',pos(25,6,10),pos(25,6,29),pos(25,-5,29));
    for (const u of [-24,22]) box(u,10,7,2,2,28,walnut);
    box(-26,-12,34,52,24,4,oak,2);
    for (const y of [-5,4]) stroke('#cf7546',pos(-25,y,38),pos(25,y,38));
    box(5,-8,38,12,21,1,['#622744','#bc4b52','#cd4043',gold]);
    box(5,13,30,12,1,8,['#622744','#bc4b52','#cd4043',gold]);
    stroke(gold,pos(5,14,32),pos(17,14,32));
    const [a,b] = pos(-13,0,38);
    oval(line,a,b,7,2);
    oval('#275369',a,b-5,6,6);
    oval('#428f95',a-1,b-6,5,5);
    rect('#7adacd',a-4,b-9,2,5);
    rect('#396780',a-3,b-15,7,6);
    rect(gold,a-4,b-15,9,2);
    rect(light,a-3,b-15,3,2);
  }

  if (id === 'lamp') {
    oval(ink,0,-2,11,5);
    oval('#9e523d',0,-4,11,4);
    oval('#fda63d',-1,-5,9,3);
    oval('#ab5b36',0,-6,6,2);
    rect(ink,-2,-52,5,45);
    rect('#bc6738',-1,-52,3,44);
    rect(gold,-1,-52,1,44);
    for (const z of [8,12,39,43,69]) {
      oval(line,0,-z,4,3);
      oval('#eb9138',0,-z-1,3,2);
      rect(light,-2,-z-2,2,2);
    }
    rect(line,9,-46,1,12);
    oval('#d47b24',9,-34,2,2);
    rect(gold,8,-35,2,2);
    polygon('#de7135',[-10,-66],[10,-66],[17,-48],[14,-46],[6,-44],[-6,-44],[-14,-46],[-17,-48]);
    polygon(gold,[-10,-66],[5,-65],[8,-46],[-6,-45],[-16,-48]);
    polygon('#ffec87',[-8,-63],[2,-62],[4,-45],[-10,-46]);
    polygon('#fff7b2',[-6,-63],[-3,-63],[-4,-45],[-9,-46]);
    for (const x of [-9,-4,4,9]) stroke('#ffa241',[x,-64],[x*1.6,-47]);
    oval('#bb642b',0,-66,10,3);
    oval('#ffb133',0,-65,9,2);
    oval('#a45334',0,-67,6,1);
    stroke('#ffe260',[-9,-64],[-6,-63],[4,-63],[8,-64]);
    stroke('#ad4b2b',[-17,-50],[-14,-48],[-4,-46],[6,-46],[15,-48],[17,-50]);
    stroke(light,[-16,-49],[-12,-47],[-6,-46],[2,-45]);
    for (let x = -14; x<=14; x+=4)
      rect('#f2ab42',x,-44-Math.round(Math.abs(x)/6),2,3);
  }

  if (id === 'plant') {
    oval(line,0,-3,10,4);
    polygon('#b35943',[-14,-20],[14,-20],[10,-4],[7,-2],[-7,-2],[-10,-4]);
    polygon('#f0a061',[-13,-18],[6,-17],[5,-3],[-7,-3],[-10,-4]);
    polygon('#ffda86',[-12,-18],[-7,-17],[-5,-4],[-8,-5]);
    stroke('#82403d',[-11,-8],[-6,-6],[5,-6],[11,-8]);
    stroke('#ffe39b',[-10,-7],[-6,-5],[4,-5]);
    oval('#963f38',0,-18,14,5);
    oval('#e97a47',0,-21,14,5);
    oval('#ffc77a',0,-22,14,4);
    oval(ink,0,-22,12,3);
    rect('#ffe9a7',-11,-18,4,2);
    const stem = '#1f4641', green = '#3a864c', lime = '#85bc3f';
    for (const [x,y] of [[-9,-56],[6,-62],[19,-51],[-20,-44],[12,-42],[-12,-39],[1,-35]]) {
      const knee: XY = [Math.round(x/4),y+9];
      stroke(stem,[Math.round(x/5),-22],knee,[x,y]);
      stroke('#5c9633',[Math.round(x/5)-1,-22],[knee[0]-1,knee[1]],[x-1,y]);
    }
    function leaf(x: number, y: number, dir: number, dark: boolean) {
      const p = (a: number,b: number): XY => [x+dir*a,y+b];
      const mid = dark ? '#2b7452' : '#59a548', hi = dark ? '#539f4d' : '#a9ce46';
      polygon(stem,p(-4,3),p(-4,-2),p(0,-5),p(7,-4),p(12,2),p(13,10),p(11,15),
              p(7,11),p(2,10),p(-3,6));
      polygon(mid,p(-3,3),p(-3,-2),p(1,-4),p(6,-3),p(11,2),p(12,10),p(10,12),
              p(7,10),p(3,9),p(-2,6));
      polygon(hi,p(-3,2),p(-2,-2),p(2,-4),p(7,-2),p(11,3),p(12,9),p(7,4),p(2,2));
      stroke(dark ? lime : '#e5e662',p(-1,-2),p(3,-3),p(6,-2));
      stroke(green,p(0,0),p(5,2),p(10,8),p(11,11));
      stroke(stem,p(-3,5),p(2,4));
      stroke(stem,p(1,8),p(5,6));
      stroke(mid,p(7,-2),p(6,1));
      stroke(mid,p(11,2),p(9,4));
    }
    leaf(-5,-56,-1,false);
    leaf(4,-63,1,false);
    leaf(13,-52,1,true);
    leaf(-14,-46,-1,true);
    leaf(0,-48,-1,false);
    leaf(7,-42,1,false);
    leaf(-9,-36,-1,false);
    leaf(-1,-32,1,true);
  }

  if (id === 'rug') {
    const wine = '#752441', red = '#b2364d', rose = '#e35b56', sand = '#ffbd70';
    for (let u=-38; u<=38; u++) {
      for (let v=-26; v<=26; v++) {
        const a = Math.abs(u), b = Math.abs(v), edge = Math.min(38-a,26-b);
        const diamond = a+1.5*b;
        let c = (u+v)%2 ? red : '#c23a4e';
        if (edge < 1) c = wine;
        else if (edge === 1 || edge === 6) c = sand;
        else if (edge <= 5) c = Math.abs((a+b)%6-3) + Math.abs(edge-4) < 2 ? sand : wine;
        else if (edge === 7) c = wine;
        else if (diamond < 27) {
          c = diamond > 24 ? sand : diamond > 21 ? rose : wine;
          if (a+b<12 || a<3 || b<2) c = rose;
          if (diamond<7) c = sand;
          if (diamond<3) c = wine;
          if (Math.abs(a-9) + Math.abs(b-6)<3) c = sand;
        } else if (Math.abs(a-24)+Math.abs(b-12)<4) c = gold;
        const [x,y] = pos(u,v,1);
        rect(c,x,y,2,1);
      }
    }
    for (let v=-25; v<=25; v+=3) {
      for (const side of [-1,1]) {
        stroke('#e78a56',pos(39*side,v,0),pos(42*side,v,0));
        stroke(light,pos(39*side,v,1),pos(42*side,v,1));
      }
    }
  }

  // A one-pixel silhouette keeps props legible against busy floorboards.
  const pixels = g.getImageData(0,0,sprite.width,sprite.height);
  const rgba = pixels.data, alpha = rgba.slice();
  const stride = 4 * sprite.width;
  for (let i = 3; i < alpha.length; i += 4) {
    if (!alpha[i] && (alpha[i-4] || alpha[i+4] || alpha[i-stride] || alpha[i+stride]))
      rgba.set([57,31,53,255],i-3);
  }
  g.putImageData(pixels,0,0);
  return sprite;
}
