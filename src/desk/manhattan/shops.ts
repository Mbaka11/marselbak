import * as T from 'three'

// Store coordinates are in metres. The glazing runs along z=0, facing +z.
export function buildShops(scene: T.Scene): void {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 2048
  const ctx = canvas.getContext('2d')!
  const atlas = new T.CanvasTexture(canvas)
  atlas.colorSpace = T.SRGBColorSpace
  atlas.anisotropy = 4
  let label = 0
  const halo = document.createElement('canvas')
  halo.width = halo.height = 128
  const h = halo.getContext('2d')!
  const grad = h.createRadialGradient(64,64,0,64,64,64)
  for (const [i,a] of [1,.64,.38,.21,.11,.06,.03,.01,0].entries())
    grad.addColorStop(i/8,'rgba(255,255,255,'+a+')')
  h.fillStyle=grad
  h.fillRect(0,0,128,128)
  const glowMap = new T.CanvasTexture(halo)
  const materials = [
    new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),
    new T.MeshBasicMaterial({vertexColors:true,map:atlas,transparent:true,depthWrite:false}),
    new T.MeshBasicMaterial({vertexColors:true,map:glowMap,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false,side:T.DoubleSide,forceSinglePass:true}),
    new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.21,depthWrite:false,side:T.DoubleSide,forceSinglePass:true}),
  ]
  type Point = [number,number,number]
  const gold=0xd59953, brass=0x885138, dark=0x12121c, steel=0x546079, pink=0xff307e, cyan=0x58efff, mint=0x51ffc2
  let seed=512
  function rand(){ seed=(seed*16807)%2147483647; return seed/2147483647 }

  for(const [id,side,street,tint] of [[0,1,0,0xff923d],[1,-1,-3,pink],[2,-1,10,mint],[3,1,-13,0xffe3a1]]){
    const root = new T.Group()
    root.position.set(-8.5*side,0,street)
    root.rotation.y=side*Math.PI/2
    scene.add(root)
    const batches=materials.map(()=>({p:[] as number[],c:[] as number[],uv:[] as number[],idx:[] as number[]}))
    const col=new T.Color()
    function quad(a:Point,b:Point,c:Point,d:Point,color:number,shade=1,end=shade,m=0,u=0,v=0,w=1,l=1){
      const batch=batches[m], n=batch.p.length/3
      batch.p.push(...a,...b,...c,...d)
      batch.idx.push(n,n+1,n+2,n,n+2,n+3)
      batch.uv.push(u,v,u+w,v,u+w,v+l,u,v+l)
      col.setHex(color)
      for(const s of [shade,shade,end,end]) batch.c.push(col.r*s,col.g*s,col.b*s)
    }
    function box(x:number,y:number,z:number,w:number,height:number,depth:number,color:number,lower=.68){
      const a=x-w/2,b=x+w/2,f=z+depth/2,r=z-depth/2,t=y+height/2,s=y-height/2
      quad([a,s,f],[b,s,f],[b,t,f],[a,t,f],color,lower,1)
      quad([b,s,r],[a,s,r],[a,t,r],[b,t,r],color,lower*.7,.75)
      for(const k of [a,b]) quad([k,s,r],[k,s,f],[k,t,f],[k,t,r],color,lower*.46,.54)
      for(const k of [s,t]) quad([a,k,r],[b,k,r],[b,k,f],[a,k,f],color,k===s?.26:1.16)
    }
    function pool(x:number,y:number,z:number,w:number,height:number,color:number,strength=.48,floor=false){
      const pt=(a:number,b:number):Point=>[x+a*w/2,y+(floor?0:b*height/2),z+(floor?b*height/2:0)]
      quad(pt(-1,-1),pt(1,-1),pt(1,1),pt(-1,1),color,strength,strength,2)
    }
    function sign(str:string,x:number,y:number,z:number,width:number,height:number,color:string,font='bold 110px Arial',face=0){
      const u=label%2*1024,v=Math.floor(label++/2)*128
      ctx.save()
      ctx.beginPath()
      ctx.rect(u+6,v+5,1012,118)
      ctx.clip()
      ctx.translate(u+512,v+64)
      ctx.font=font
      ctx.textAlign='center'
      ctx.textBaseline='middle'
      const metrics=ctx.measureText(str)
      ctx.scale(960/metrics.width,90/(metrics.actualBoundingBoxAscent+metrics.actualBoundingBoxDescent))
      ctx.fillStyle=color
      ctx.shadowColor=color
      ctx.shadowBlur=12
      const dy=(metrics.actualBoundingBoxAscent-metrics.actualBoundingBoxDescent)/2
      ctx.fillText(str,0,dy)
      ctx.shadowBlur=0
      ctx.fillStyle='#fff8ec'
      ctx.globalAlpha=.56
      ctx.fillText(str,0,dy)
      ctx.restore()
      const pt=(i:number,j:number):Point=>[x+(face?0:i*width/2),y+j*height/2,z-face*i*width/2]
      quad(pt(-1,-1),pt(1,-1),pt(1,1),pt(-1,1),0xffffff,1,1,1,u/2048,1-(v+128)/2048,.5,1/16)
    }
    const restaurant=id===0, video=id===1, bank=id===2
    const trim=restaurant?gold:video?cyan:bank?0x53bc9e:0xb59978
    const wall=[0x69202a,0x383261,0x285451,0x645751][id]
    const stone=[0x40242a,0x24223b,0x1d3939,0x373341][id]
    box(0,.015,-2.45,13,.06,5.1,stone)
    box(0,4,-2.5,13,.2,5,wall)
    box(0,2,-5,13,4,.12,wall,.19)
    for(const s of [-1,1]){
      box(s*6.4,2,-2.5,.2,4,5,wall)
      box(s*3.8,.24,0,5.4,.48,.36,stone,.22)
      box(s*3.8,.5,.04,5.4,.05,.38,trim)
      for(const xp of [1.13,3.85,6.25]){
        const x=s*xp,w=xp===6.25?.48:xp===1.13?.23:.1
        box(x,1.96,0,w,3.92,.4,stone)
        box(x,2,.218,.033,4,.04,trim)
        if(xp===6.25){
          box(x,.3,0,.5,.6,.61,dark)
          box(x,3.68,0,.49,.23,.55,trim)
          box(x,2.55,.26,.18,.78,.14,tint)
          pool(x,2.55,.36,1.4,2,tint)
        }
      }
      // Paired glass doors, push bars and metal kick plates.
      if(!bank){
        quad([s*.08,.3,.08],[s*.94,.3,.08],[s*.94,2.72,.08],[s*.08,2.72,.08],0x76809b,.3,.8,3)
      }
      for(const x of [s*.04,s*.98]) box(x,1.4,.095,.075,2.8,.12,trim)
      box(s*.5,.18,.085,1,.24,.12,stone)
      box(s*.5,2.76,.085,1,.09,.12,trim)
      if(!bank) box(s*.2,1.28,.205,.045,.72,.09,trim)
      for(const x of [2.44,5.04]){
        const a=s*x-1.18,b=s*x+1.18
        quad([a,.54,.091],[b,.54,.091],[b,3.78,.091],[a,3.78,.091],0x577798,.24,1,3)
        quad([a,2.14,.095],[a,2.53,.095],[b,3.64,.095],[b,3.42,.095],0x89a7c4,.14,.44,3)
      }
      for(const xp of [2.48,5.03]){
        const x=xp*s
        box(x,3.84,-2,1.48,.07,.53,tint)
        pool(x,.053,-2,4,4,tint,.24,true)
        pool(x,2.41,-4.88,4.3,4.7,tint)
        box(x,2.15,-4.87,1.98,2.96,.05,stone)
        box(x,2.15,-4.82,1.84,2.82,.06,wall)
      }
    }
    box(0,3.79,.02,13,.2,.46,stone)
    box(0,4.66,-.09,13,1.6,.54,stone)
    for(const y of [3.93,5.31,5.44]) box(0,y,.19,13,.06,.32,y===5.44?stone:trim)
    pool(0,4.6,.24,11,2.5,tint,.28)
    if(id<3){
      const x=side*3.89
      box(x,4.24,1.32,.19,1.16,2.42,dark)
      for(const y of [3.68,4.8])box(x,y,1.32,.235,.045,2.45,tint)
      box(x,4.24,2.52,.23,1.12,.05,tint)
      for(const f of [-1,1])
        sign(['D O R S I A','VHS','ATM'][id],x+f*.103,4.24,1.32,restaurant?2.12:1.46,.61,['#ffb853','#ff2991','#21ff96'][id],restaurant?'105px Georgia':'bold 110px Arial',f)
      pool(x,4.24,2.58,1.8,2.6,tint,.45)
    }

    if(restaurant){
      const serif='110px Georgia'
      // The name is on the canopy. A stepped brass sunburst sits behind it.
      for(let i=-8;i<=8;i++){
        const h=.87-Math.abs(i)*.085
        box(i*.238,4.62,.22,.105,h,.055,i%2?brass:gold)
      }
      for(const s of [-1,1]){
        for(let i=0;i<3;i++) box(4.65*s,4.62+(i-1)*.115,.22,2.55-Math.abs(i-1)*.6,.036,.06,gold)
        for(const xp of [1.45,3.84,5.86]){
          for(let i=-3;i<=3;i++) box(xp*s+i*.076,2,-.23,.085,3.64,.21+rand()*.17,i%2?0x66152a:0x9d2634,.21)
        }
        for(const xp of [2.53,5.03]){
          const x=xp*s
          for(const z of [-1.28,-3.51]){
            for(const dir of [-1,1]){
              box(x+dir*.72,.55,z,.16,1.06,.59,0x751c27,.14)
              box(x+dir*.61,.48,z,.42,.13,.6,0x521522)
            }
            box(x,.43,z,.82,.79,.78,0xc08660,.11)
            box(x,.84,z,.94,.06,.89,0xffdeb1)
            box(x,.98,z,.048,.23,.048,0xffde90)
            box(x,1.13,z,.039,.085,.039,0xfffee4)
            pool(x,1.14,z+.05,1.35,1.42,0xff9938,1)
            for(const d of [-1,1]){
              box(x+d*.29,.89,z,.24,.025,.26,0xffede4)
              box(x+d*.22,.98,z-.2,.054,.18,.055,0x9e5a37)
            }
          }
          box(x,3.29,-1.61,.027,1.16,.027,brass)
          box(x,2.66,-1.61,.53,.28,.46,0xffcb78,1.35)
          pool(x,2.56,-1.34,2,2,0xff8836)
          for(let i=0;i<5;i++)box(x+.16*(i-2),2.25,-4.74,.055,1.63-.27*Math.abs(i-2),.09,gold)
        }
      }
      box(0,3.17,1.36,3.56,.67,2.7,0x991630,.42)
      for(const y of [2.87,3.42])box(0,y,1.38,3.61,.038,2.73,gold)
      sign('D O R S I A',0,3.15,2.72,2.6,.41,'#ffd798',serif)
      for(const s of [-1,1])sign('✦    ✦    ✦',1.79*s,3.15,1.4,1.72,.29,'#ffd798',serif,s)
      for(let i=-7;i<=7;i++){
        box(i*.225,2.81,2.59,.059,.065,.063,0xffefae)
        pool(i*.225,2.81,2.64,.48,.48,tint,.85)
      }
      box(0,.029,1.45,1.92,.03,2.7,0x761426)
      pool(0,.057,1.45,3.6,3.6,tint,.21,true)
    } else if(video){
      sign('VIDEO',-2.7,4.64,.23,4.86,1.24,'#ff147d','italic 900 110px Arial')
      sign('N I G H T   S H I F T',2.68,4.66,.23,4.43,.62,'#23eaff')
      sign('OPEN',4.72,1.93,.18,1.46,.59,'#ff127c','italic bold 110px Arial')
      pool(4.72,1.93,.2,2.74,1.32,pink,.63)
      for(const y of [3.32,3.52]){
        box(0,y,.14,12,.038,.056,y===3.32?pink:cyan)
        pool(0,y,.19,17,1,y===3.32?pink:cyan,.46)
      }
      for(const s of [-1,1]){
        for(const z of [-1.13,-3.86]){
          const rows=z===-1.13?3:6
          box(3.56*s,rows*.212,z,4.65,rows*.424,.33,0x191835)
          for(let r=0;r<rows;r++){
            box(3.56*s,r*.418+.09,z+.17,4.65,.063,.27,steel)
            for(let i=0;i<20;i++){
              const x=(1.38+i*.228)*s,y=r*.418+.29
              const cover=[0xb33969,0x3680af,0xd59331,0x6647ae,0x27243c][Math.floor(rand()*5)]
              box(x,y,z+.205,.209,.332,.09,cover,.18)
              box(x,y+.083*rand(),z+.26,.155,.037,.01,0xc6bdca)
            }
          }
        }
        sign(s===1?'NEW RELEASES':'STAFF PICKS',3.56*s,2.97,-3.53,3.72,.42,'#34ffff')
        for(let i=0;i<3;i++)box(s*(2+i*1.6),3.76,-2.35,.085,.09,3.9,i===1?pink:cyan)
      }
    } else if(bank){
      sign('M E R I D I A N',-1.81,4.62,.21,6.2,.83,'#55ffbc','bold 110px Georgia')
      sign('24 HOUR   ATM',3.64,4.62,.21,3.72,.57,'#39ff97')
      box(0,1.89,-.24,2.14,3.78,.5,0x20413d)
      box(0,1.26,.14,1.37,2.49,.32,steel)
      box(0,1.49,.32,1.19,1.26,.09,dark)
      box(-.14,1.64,.377,.71,.55,.038,0x083928)
      sign('INSERT CARD',-.14,1.64,.401,.53,.072,'#77ffba')
      for(const s of [-1,1])for(let i=0;i<3;i++)
        box(-.14+s*.403,1.53+.11*i,.39,.073,.052,.045,0xb6bfbc)
      box(.41,1.53,.38,.23,.048,.06,mint)
      box(0,1.08,.415,.9,.095,.31,steel)
      for(let i=0;i<12;i++)box((i%3-1)*.067,1.14,.38+Math.floor(i/3)*.045,.055,.023,.033,0xb8c3c4)
      box(0,.75,.313,.55,.087,.06,dark)
      box(0,2.53,.25,1.5,.13,.59,mint)
      sign('ATM',0,3.18,.04,1.31,.59,'#21ff96')
      pool(0,1.72,.6,2.65,3.6,mint,.51)
      pool(0,.051,1,3,3,mint,.27,true)
      for(const s of [-1,1]){
        box(3.67*s,.74,-2.86,4.31,1.46,1,0x3f6560)
        box(3.67*s,1.48,-2.86,4.42,.084,1.18,mint)
        for(let i=0;i<12;i++)box((1.55+i*.37)*s,2.34,-1,.154,3.27,.11,0x417771)
        box(s*3.64,1.37,.123,4.62,.1,.05,mint)
      }
    } else {
      sign('P A R K    A V E N U E',0,4.62,.21,7,.69,'#fdd89c','110px Georgia')
      box(0,3.17,.11,1.18,.51,.25,0x941425)
      sign('E X I T',0,3.17,.25,.95,.34,'#ff533f')
      sign('18',0,2.12,.116,.4,.37,'#f6c574','105px Georgia')
      sign('AFTER HOURS',0,1.86,.116,.98,.083,'#ffe1ad')
      pool(0,3.17,.29,2.5,1.3,0xff241a)
      for(const s of [-1,1]){
        for(const xp of [2.45,5.04]){
          box(xp*s,1.48,-4.68,1.6,2.94,.21,brass)
          box(xp*s,1.43,-4.54,.022,2.86,.1,dark)
          box(xp*s,3.21,-4.51,.21,.12,.1,tint)
          for(let i=-2;i<=2;i++)box(xp*s+i*.24,3.45,-2.34,.1,.76-Math.abs(i)*.16,.11,tint)
        }
        box(s*3.76,.6,-1.73,3.88,1.15,.92,stone)
        box(s*3.76,1.21,-1.73,4,.08,1,gold)
        box(s*3.76,1.48,-1.73,.57,.52,.49,0x978675)
      }
    }
    batches.forEach(({p,c,uv,idx},i)=>{
      if(!idx.length)return
      const geometry=new T.BufferGeometry()
      geometry.setAttribute('position',new T.Float32BufferAttribute(p,3))
      geometry.setAttribute('color',new T.Float32BufferAttribute(c,3))
      geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
      geometry.setIndex(idx)
      const mesh=new T.Mesh(geometry,materials[i])
      mesh.renderOrder=[0,3,2,1][i]
      root.add(mesh)
    })
  }
}
