import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const news = [[-5.47, 10.5], [5.5, -8.2]]
const hydrants = [[5.23, 6.55], [-5.23, -9.82], [5.23, -23.45]]
const bins = [[-5.42, -4.88], [5.41, 15.17], [-5.42, -20.1]]
const meters = [[-5.12, 3.48], [5.12, -17.36], [-5.12, -15.91], [5.12, -.71]]
export const blockers: [number,number,number][] = [
  ...news.map(([x,z]):[number,number,number]=>[x,z,.47]),
  ...hydrants.map(([x,z]):[number,number,number]=>[x,z,.25]),
  ...bins.map(([x,z]):[number,number,number]=>[x,z,.37]),
  ...meters.map(([x,z]):[number,number,number]=>[x,z,.16]),
]

function frontPage(index:number){
  const page=document.createElement('canvas')
  page.width=384
  page.height=512
  const c=page.getContext('2d')!
  c.fillStyle='#aaa499'
  c.fillRect(0,0,384,512)
  c.fillStyle=index?'#1b2131':'#941a28'
  c.fillRect(8,8,368,77)
  c.fillStyle='#eee5d0'
  c.textAlign='center'
  c.font='italic 900 52px Georgia'
  c.fillText(index?'City Standard':'DAILY STAR',192,64,353)
  c.fillStyle='#1a1b24'
  c.font='bold 14px Arial'
  c.fillText('METRO   •   FRIDAY, OCTOBER 21, 1988   •   35¢',192,104)
  c.font='900 66px Arial'
  c.fillText(index?'FLOOR 18':'NO TABLES',192,172,360)
  c.fillRect(10,186,364,3)
  c.fillStyle='#65606a'
  c.fillRect(10,196,243,220)
  for(let i=0;i<9;i++){
    const x=10+i*27, y=215+Math.floor(118*Math.abs(Math.cos(i*2.3)))
    c.fillStyle=i%2?'#292732':'#3a3641'
    c.fillRect(x,y,27,416-y)
    c.fillRect(x+6,y-13,15,13)
    c.fillStyle='#999083'
    for(let j=y+5;j<410;j+=9)
      for(let k=0;k<3;k++) if((k+j+i)%4)c.fillRect(x+k*8+3,j,4,4)
  }
  c.fillStyle='#383039'
  for(let i=0;i<3;i++)
    for(let j=i===2?198:428;j<505;j+=7)c.fillRect(10+i*122,j,j%5?112:82,3)
  const map=new T.CanvasTexture(page)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return map
}

export function props(scene:T.Scene):void {
  const parts:T.BufferGeometry[]=[]
  const iron=0x282938, nickel=0x868492, black=0x11131e
  const cube=new T.BoxGeometry()
  const normal=new T.Vector3(), lamp=new T.Vector3(-.42,.8,.43).normalize()
  const color=new T.Color()
  let centerX=0,centerZ=0,yaw=0
  function local(x:number,z:number,angle=0){centerX=x;centerZ=z;yaw=angle}
  function place(g:T.BufferGeometry,x:number,y:number,z:number,paint:number){
    g.translate(x,y,z).rotateY(yaw).translate(centerX,0,centerZ)
    const n=g.getAttribute('normal')
    const data=new Float32Array(n.count*3)
    for(let i=0;i<n.count;i++){
      normal.fromBufferAttribute(n,i)
      color.setHex(paint).multiplyScalar(.28+.81*Math.max(0,lamp.dot(normal))+.19*normal.y)
      color.toArray(data,i*3)
    }
    g.setAttribute('color',new T.BufferAttribute(data,3))
    if(!g.index) g.setIndex(Array.from({length:n.count},(_,i)=>i))
    parts.push(g)
  }
  function block(x:number,y:number,z:number,w:number,h:number,d:number,paint:number){
    place(cube.clone().scale(w,h,d),x,y,z,paint)
  }
  function drum(y:number,r:number,h:number,paint:number,top=r){
    place(new T.CylinderGeometry(top,r,h,16),0,y,0,paint)
  }
  function shadow(r:number){
    drum(.003,r,.004,0x10101b)
  }
  news.forEach(([x,z],i)=>{
    const angle=Math.sign(x)*1.03
    local(x,z,angle)
    const enamel=i?0x2871a5:0xf4a72a
    shadow(.49)
    block(0,.06,0,.66,.12,.54,iron)
    block(0,.31,0,.42,.5,.38,enamel)
    block(0,.88,0,.72,.83,.55,enamel)
    block(0,1.30,0,.75,.05,.59,enamel)
    block(-.07,.88,.28,.52,.72,.04,iron)
    block(.257,1.09,.29,.13,.31,.042,nickel)
    block(.257,1.14,.32,.016,.084,.02,black)
    block(.257,1.01,.32,.09,.04,.034,iron)
    block(.23,.76,.34,.035,.21,.04,nickel)
    for(const y of [.66,.86])block(.23,y,.31,.036,.03,.09,nickel)
    const paper=new T.Mesh(new T.PlaneGeometry(.46,.63).translate(-.07,.88,.302).rotateY(angle),
      new T.MeshBasicMaterial({map:frontPage(i)}))
    paper.position.set(x,0,z)
    scene.add(paper)
  })
  for(const [x,z] of hydrants){
    local(x,z,.26)
    shadow(.32)
    drum(.08,.21,.16,iron)
    drum(.42,.139,.61,0xc42827)
    for(const y of [.18,.66,.71])drum(y,.17,.037,0xe84531)
    drum(.79,.159,.127,0xb12b26,.069)
    drum(.88,.044,.077,iron)
    for(let i=0;i<3;i++){
      const a=i*Math.PI/2
      for(const [d,r,h,p] of [[.151,.094,.13,0xba3029],[.217,.082,.042,iron],[.252,.032,.04,nickel]])
        place(new T.CylinderGeometry(r,r,h,8).rotateX(Math.PI/2).rotateY(a),d*Math.sin(a),.455,d*Math.cos(a),p)
    }
  }
  for(const [x,z] of bins){
    local(x,z)
    shadow(.395)
    drum(.39,.234,.76,black,.296)
    for(let i=0;i<22;i++){
      const a=i*Math.PI/11
      place(cube.clone().scale(.018,.872,.019).rotateX(.075).rotateY(a),.29*Math.sin(a),.45,.29*Math.cos(a),0x44605c)
    }
    for(let i=0;i<=6;i++)
      place(new T.TorusGeometry(.255+i*.011,i===6?.024:.012,5,24).rotateX(Math.PI/2),0,.044+i*.14,0,0x405553)
    for(let i=0;i<3;i++)place(new T.IcosahedronGeometry(.081),i*.13-.14,.775,.054*Math.sin(i*4),i===1?0x95482b:0x958374)
  }
  for(const [x,z] of meters){
    local(x,z,Math.sign(x)*1.25)
    shadow(.15)
    drum(.06,.087,.12,iron)
    drum(.59,.04,1.12,0x606473)
    block(0,1.18,0,.182,.27,.16,iron)
    place(new T.CylinderGeometry(.144,.144,.189,12).rotateX(Math.PI/2),0,1.349,0,nickel)
    block(0,1.369,.097,.196,.091,.02,black)
    block(.046,1.369,.109,.072,.055,.01,0xed3934)
    block(0,1.194,.087,.062,.021,.028,nickel)
  }
  for(const [x,z] of [[.85,8.45],[-1.45,-9.15],[.21,-21]]){
    local(x,z,.77)
    drum(-.137,.49,.004,black)
    drum(-.133,.443,.004,0x41404b)
    for(let i=-4;i<=4;i++){
      const width=Math.sqrt(.17-(i*.083)**2)*2
      block(0,-.13,i*.083,width,.004,.037,black)
    }
  }
  const merged=mergeGeometries(parts)
  scene.add(new T.Mesh(merged,new T.MeshBasicMaterial({vertexColors:true})))
}
