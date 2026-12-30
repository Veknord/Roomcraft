import Phaser from 'phaser';
import './style.css';

type ItemId = 'sofa'|'table'|'plant'|'lamp'|'rug';
type Furniture = {id:ItemId;name:string;size:string;emoji:string;color:number;w:number;h:number};
const ITEMS:Furniture[]=[
 {id:'sofa',name:'Cloud sofa',size:'2 × 1 tiles',emoji:'🛋️',color:0xb8a5a0,w:2,h:1},
 {id:'table',name:'Coffee table',size:'1 × 1 tile',emoji:'🪵',color:0xb9875e,w:1,h:1},
 {id:'plant',name:'Little plant',size:'1 × 1 tile',emoji:'🪴',color:0x71957b,w:1,h:1},
 {id:'lamp',name:'Floor lamp',size:'1 × 1 tile',emoji:'💡',color:0xd9b96f,w:1,h:1},
 {id:'rug',name:'Soft rug',size:'2 × 2 tiles',emoji:'🧶',color:0xc58c83,w:2,h:2}
];
const COLS=5,ROWS=4;
type Placed={id:ItemId,x:number,y:number};
class RoomScene extends Phaser.Scene{
 private placed:Placed[]=[];private sprites=new Map<ItemId,Phaser.GameObjects.Container>();private ghost?:Phaser.GameObjects.Graphics;private active?:ItemId;private tileW=58;private tileH=29;private roomX=0;private roomY=0;private draggingPlaced=false;private startCell={x:0,y:0};
 constructor(){super('room')}
 create(){this.drawRoom();this.ghost=this.add.graphics().setDepth(100);this.input.on('pointermove',(p:Phaser.Input.Pointer)=>this.movePointer(p));this.input.on('pointerup',()=>this.drop());this.input.on('pointerupoutside',()=>this.drop());this.scale.on('resize',()=>{this.scene.restart()});this.renderPlaced();this.events.on('shutdown',()=>this.sprites.clear())}
 private drawRoom(){const w=this.scale.width,h=this.scale.height;this.tileW=Math.min(62,w/8.2);this.tileH=this.tileW/2;this.roomX=w/2;this.roomY=h*.24;const g=this.add.graphics();g.fillStyle(0xe5eee8,1);g.fillPoints([this.iso(0,0),this.iso(COLS,0),this.iso(COLS,ROWS),this.iso(0,ROWS)],true);g.lineStyle(2,0xb7c9bd,1);g.strokePoints([this.iso(0,0),this.iso(COLS,0),this.iso(COLS,ROWS),this.iso(0,ROWS),this.iso(0,0)],true);
 // back and side walls create the open-front cutaway
 const back=this.iso(0,0),right=this.iso(COLS,0),left=this.iso(0,ROWS);
 g.fillStyle(0xdce9e8,1);g.fillPoints([back,right,{x:right.x,y:right.y-95},{x:back.x,y:back.y-95}],true);
 g.fillStyle(0xe9e5d9,1);g.fillPoints([back,left,{x:left.x,y:left.y-95},{x:back.x,y:back.y-95}],true);
 g.lineStyle(2,0xc0d0c8,1);g.lineBetween(back.x,back.y-95,right.x,right.y-95);g.lineBetween(back.x,back.y-95,left.x,left.y-95);
 // wall panels
 for(let i=1;i<COLS;i++){const a=this.iso(i,0),b={x:a.x,y:a.y-95};g.lineStyle(1,0xcbd9d5,.65);g.lineBetween(a.x,a.y,b.x,b.y)}
 // floor grid
 g.lineStyle(1,0xc6d4ca,.65);for(let x=1;x<COLS;x++){const a=this.iso(x,0),b=this.iso(x,ROWS);g.lineBetween(a.x,a.y,b.x,b.y)}for(let y=1;y<ROWS;y++){const a=this.iso(0,y),b=this.iso(COLS,y);g.lineBetween(a.x,a.y,b.x,b.y)}
 // soft floor shadow
 g.fillStyle(0x9eafa2,.12);g.fillEllipse(w/2,h*.78,w*.6,14);
 }
 private iso(x:number,y:number){return{x:this.roomX+(x-y)*this.tileW/2,y:this.roomY+(x+y)*this.tileH/2}}
 private cellAt(px:number,py:number){const dx=px-this.roomX,dy=py-this.roomY;return{x:Math.floor((dx/this.tileW+dy/this.tileH)),y:Math.floor((dy/this.tileH-dx/this.tileW))}}
 private item(id:ItemId){return ITEMS.find(i=>i.id===id)!}
 private valid(id:ItemId,x:number,y:number,ignore?:ItemId){const a=this.item(id);if(x<0||y<0||x+a.w>COLS||y+a.h>ROWS)return false;return !this.placed.some(p=>{if(p.id===ignore)return false;const b=this.item(p.id);return x<p.x+b.w&&x+a.w>p.x&&y<p.y+b.h&&y+a.h>p.y})}
 private drawPiece(id:ItemId,x:number,y:number,alpha=1){const a=this.item(id),p=this.iso(x+a.w/2,y+a.h/2);const c=this.add.container(p.x,p.y).setDepth((x+y)*10+10).setAlpha(alpha);const g=this.add.graphics();const tw=this.tileW,th=this.tileH;g.fillStyle(0x66796e,.13);g.fillEllipse(0,th*.25,tw*a.w*.9,th*a.h*.7);g.fillStyle(a.color,1);g.fillPoints([{x:-tw*a.w*.27,y:0},{x:0,y:-th*a.h*.36},{x:tw*a.w*.27,y:0},{x:0,y:th*a.h*.36}],true);g.lineStyle(2,0x6d7164,.55);g.strokePoints([{x:-tw*a.w*.27,y:0},{x:0,y:-th*a.h*.36},{x:tw*a.w*.27,y:0},{x:0,y:th*a.h*.36}],true);
 // blocky pixel-art furniture silhouette
 const bw=Math.max(16,tw*a.w*.48),bh=Math.max(16,th*a.h*.9);g.fillStyle(a.color,1);g.fillRoundedRect(-bw/2,-bh*.75,bw,bh*.65,3);g.fillStyle(0xffffff,.25);g.fillRect(-bw/2+3,-bh*.75+3,bw-6,3);g.fillStyle(0x5d625b,.5);g.fillRect(-bw/2,-bh*.12,bw,3);
 if(id==='sofa'){g.fillStyle(0xd9c7bd,1);g.fillRoundedRect(-bw/2+3,-bh*.7,bw/2-4,bh*.37,3);g.fillRoundedRect(2,-bh*.7,bw/2-5,bh*.37,3)}
 if(id==='plant'){g.fillStyle(0x9b765b,1);g.fillRect(-7,-bh*.55,14,13);g.fillStyle(0x6f9c79,1);g.fillRect(-2,-bh*.95,5,17);g.fillRect(-11,-bh*.85,10,5);g.fillRect(4,-bh*.9,10,5)}
 if(id==='lamp'){g.fillStyle(0xd5b968,1);g.fillRect(-2,-bh*.95,4,bh*.8);g.fillPoints([{x:-10,y:-bh*.92},{x:0,y:-bh*1.12},{x:10,y:-bh*.92}],true)}
 c.add(g);return c}
 private renderPlaced(){this.placed.forEach(p=>{const c=this.drawPiece(p.id,p.x,p.y);this.sprites.set(p.id,c)})}
 startDrag(id:ItemId,fromPlaced=false){if(this.active)return;this.active=id;this.draggingPlaced=fromPlaced;const existing=this.placed.find(p=>p.id===id);if(existing){this.startCell={x:existing.x,y:existing.y};this.placed=this.placed.filter(p=>p.id!==id);this.sprites.get(id)?.destroy();this.sprites.delete(id)}this.ghost?.clear()}
 private movePointer(p:Phaser.Input.Pointer){if(!this.active||!this.ghost)return;const cell=this.cellAt(p.x,p.y),a=this.item(this.active);this.ghost.clear();const ok=this.valid(this.active,cell.x,cell.y);const c=this.iso(cell.x+a.w/2,cell.y+a.h/2);this.ghost.fillStyle(ok?0x75a58a:0xc77f73,.28);this.ghost.fillPoints([{x:c.x-this.tileW*a.w*.28,y:c.y},{x:c.x,y:c.y-this.tileH*a.h*.36},{x:c.x+this.tileW*a.w*.28,y:c.y},{x:c.x,y:c.y+this.tileH*a.h*.36}],true);this.ghost.lineStyle(2,ok?0x54866b:0xb7655a,.9);this.ghost.strokePoints([{x:c.x-this.tileW*a.w*.28,y:c.y},{x:c.x,y:c.y-this.tileH*a.h*.36},{x:c.x+this.tileW*a.w*.28,y:c.y},{x:c.x,y:c.y+this.tileH*a.h*.36}],true)}
 private drop(){if(!this.active)return;const p=this.input.activePointer,cell=this.cellAt(p.x,p.y);if(this.valid(this.active,cell.x,cell.y)){this.placed.push({id:this.active,x:cell.x,y:cell.y})}else if(this.draggingPlaced){this.placed.push({id:this.active,x:this.startCell.x,y:this.startCell.y})}this.active=undefined;this.draggingPlaced=false;this.ghost?.clear();this.sprites.forEach(s=>s.destroy());this.sprites.clear();this.renderPlaced();updateUI()}
 reset(){this.placed=[];this.active=undefined;this.sprites.forEach(s=>s.destroy());this.sprites.clear();this.ghost?.clear();updateUI()}
 pointerAt(x:number,y:number){const p=this.input.activePointer;p.x=x;p.y=y;this.movePointer(p)}
 finishPointer(x:number,y:number){const p=this.input.activePointer;p.x=x;p.y=y;this.drop()}\n getPlaced(){return this.placed.map(p=>p.id)}
}
let scene:RoomScene;
const game=new Phaser.Game({type:Phaser.CANVAS,parent:'game',backgroundColor:'#f7faf6',pixelArt:true,antialias:false,scale:{mode:Phaser.Scale.RESIZE,width:800,height:600},scene:[RoomScene]});
game.events.once('ready',()=>{scene=game.scene.getScene('room') as RoomScene});
function updateUI(){if(!scene)return;const placed=scene.getPlaced();document.querySelector('#placed-count')!.textContent=`${placed.length} / ${ITEMS.length} PLACED`;document.querySelector('#item-count')!.textContent=`${ITEMS.length-placed.length} LEFT`;document.querySelectorAll<HTMLElement>('.furniture-card').forEach(el=>{el.classList.toggle('used',placed.includes(el.dataset.id as ItemId))});document.querySelector('#completion')!.classList.toggle('hidden',placed.length!==ITEMS.length)}
function buildInventory(){const list=document.querySelector('#inventory-list')!;list.innerHTML='';ITEMS.forEach(item=>{const card=document.createElement('div');card.className='furniture-card';card.dataset.id=item.id;card.innerHTML=`<div class="furniture-icon">${item.emoji}</div><div><div class="furniture-name">${item.name}</div><div class="furniture-size">${item.size}</div></div>`;card.addEventListener('pointerdown',e=>{if(card.classList.contains('used'))return;e.preventDefault();const bounds=document.querySelector('#game')!.getBoundingClientRect();const pointer=e as PointerEvent;scene.startDrag(item.id);scene.pointerAt((pointer.clientX-bounds.left)*game.scale.width/bounds.width,(pointer.clientY-bounds.top)*game.scale.height/bounds.height);});list.append(card)})}
document.querySelector('#reset')!.addEventListener('click',()=>{scene?.reset()});
document.querySelector('#play-again')!.addEventListener('click',()=>scene?.reset());
buildInventory();
window.addEventListener('pointermove',e=>{if(!scene)return;const bounds=document.querySelector('#game')!.getBoundingClientRect();scene.pointerAt((e.clientX-bounds.left)*game.scale.width/bounds.width,(e.clientY-bounds.top)*game.scale.height/bounds.height)});
window.addEventListener('pointerup',e=>{if(!scene)return;const bounds=document.querySelector('#game')!.getBoundingClientRect();scene.finishPointer((e.clientX-bounds.left)*game.scale.width/bounds.width,(e.clientY-bounds.top)*game.scale.height/bounds.height)});
