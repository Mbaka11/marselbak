import * as THREE from "three";

/** Static street architecture. Facade canvases carry the window lighting and dirt. */
export function buildCity(scene: THREE.Scene): void {
  let seed = 798;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const pick = (colors: string[]) => colors[Math.floor(rand() * colors.length)];
  const group = new THREE.Group();
  group.name = "Garment district";
  scene.add(group);
  const cube = new THREE.BoxGeometry();
  const drum = new THREE.CylinderGeometry(1,1,1,14);
  const cone = new THREE.ConeGeometry(1,1,14);
  function canvas(w:number,h:number) {
    const el = document.createElement("canvas");
    el.width=w; el.height=h;
    return el.getContext("2d")!;
  }
  function texture(c:CanvasRenderingContext2D) {
    const map = new THREE.CanvasTexture(c.canvas);
    map.colorSpace=THREE.SRGBColorSpace;
    map.anisotropy=4;
    return map;
  }
  const batches: (()=>void)[] = [];
  function batch(geometry:THREE.BufferGeometry=cube,map:THREE.Texture|null=null) {
    const transforms:THREE.Matrix4[] = [], colors:THREE.Color[] = [];
    batches.push(()=>{
      const mesh = new THREE.InstancedMesh(geometry,new THREE.MeshBasicMaterial({map}),transforms.length);
      transforms.forEach((m,i)=>{ mesh.setMatrixAt(i,m); mesh.setColorAt(i,colors[i]); });
      group.add(mesh);
    });
    return (x:number,y:number,z:number,w:number,h:number,d:number,color:THREE.ColorRepresentation="#ffffff",angle=0)=>{
      const m = new THREE.Matrix4().makeRotationX(angle);
      transforms.push(m.scale(new THREE.Vector3(w,h,d)).setPosition(x,y,z));
      colors.push(new THREE.Color(color));
    };
  }
  const box=batch(), cylinder=batch(drum), roof=batch(cone);
  const iron="#121525", trim="#605968", black="#090b18";
  const warm=["#ffc479","#ffd9a5","#da8554","#ffecbd","#fbaf61"];
  const cool=["#7ebacf","#c9e9ea","#7789b7"];
  const names=["ACE  /  PRINT","WEST END BAKERY","MERCER DRUGS","LOFTS   •   214"];
  function facade(n:number,cols:number,rows:number,shop:boolean) {
    const W=cols*128,H=rows*160+(shop?0:256);
    const c=canvas(W,H);
    function rect(color:string,x:number,y:number,w:number,h:number) {
      c.fillStyle=color; c.fillRect(x,y,w,h);
    }
    rect(["#392934","#26273a","#443544","#29293c"][n%4],0,0,W,H);
    for(let y=0;y<H;y+=5) for(let x=-(y%2)*7;x<W;x+=14)
      rect(pick(["#ffc6990d","#0e021e24","#12122433","#a799bb12"]),x,y,13,4);
    for(let i=0;i<900;i++)
      rect("#04082016",rand()*W,rand()*H,rand()*7,rand()*94);
    for(let r=0;r<rows;r++) {
      const y=r*160;
      if(n%2===0) {
        rect("#100d2055",0,y,W,9);rect("#756779",0,y,W,2);
      }
      for(let j=0;j<cols;j++) {
        const x=j*128;
        if(n%2){
          rect("#15112277",x,y,16,160); rect("#595366",x,y,3,160);
        }
        const lit=rand()<.36;
        const col=lit?pick(rand()<.8?warm:cool):pick(["#1b243e","#161c31","#0e1224"]);
        c.shadowBlur=lit?32:0;
        c.shadowColor=col+"96";
        rect(black,x+29,y+27,74,107); c.shadowBlur=0;
        rect("#504556",x+33,y+33,65,97);
        rect(col,x+36,y+36,59,89);
        const shade=Math.floor(rand()*48);
        rect("#251c3588",x+36,y+36,59,shade);
        for(let k=0;k<shade;k+=3)rect("#16122666",x+36,y+36+k,59,1);
        if(rand()<.6)rect("#160d2655",x+36,y+36,rand()*26,89);
        for(let k=0;k<6;k++)rect("#090c1e99",x+36+rand()*51,y+125,8,-rand()*18);
        rect(iron,x+64,y+36,3,89);rect(iron,x+34,y+79,63,5);
        rect("#151023aa",x+22,y+131,89,14);
        rect("#756777",x+21,y+129,88,4);
        rect("#514452",x+21,y+23,88,7);
        if(rand()<.22) {
          rect(black,x+57,y+106,45,29);rect("#827883",x+55,y+103,44,22);
          for(let k=0;k<6;k++)rect(iron,x+57,y+106+k*3,32,2);
        }
      }
    }
    if(!shop){
      const y=H-256;
      rect("#100f1e",0,y,W,256);
      rect(n%2?"#492337":"#173745",10,y+14,W-20,58);
      c.textAlign="center";c.font="bold 36px Georgia";
      c.shadowColor="#ff8855"; c.shadowBlur=12;
      c.fillStyle="#ffe4ae"; c.fillText(names[Math.floor(n/2)],W/2,y+56,W-36);
      c.shadowBlur=0;
      for(let j=0;j<cols;j++){
        const x=j*128;
        rect("#4b4253",x,y+80,126,176);
        rect(j===1?"#152339":"#363444",x+7,y+85,112,171);
        if(j!==1)for(let k=0;k<32;k++){
          rect("#0f1022",x+7,y+90+k*5,112,2);
          rect("#736077",x+7,y+92+k*5,112,1);
        }
        else {
          rect("#c6865e",x+12,y+89,102,28);
          rect("#e8bd83",x+17,y+166,5,29);
          rect("#0a1021",x+12,y+208,102,45);
        }
      }
    }
    const gradient=c.createLinearGradient(0,0,W,0);
    gradient.addColorStop(0,"#02051988");gradient.addColorStop(.15,"#00000000");
    gradient.addColorStop(.85,"#00000000");gradient.addColorStop(1,"#02051988");
    c.fillStyle=gradient;c.fillRect(0,0,W,H);
    return batch(cube,texture(c));
  }
  function tank(x:number,y:number,z:number) {
    for(const a of [-1,1]) for(const b of [-1,1])
      box(x+a,y+1,z+b,.16,2,.16,iron);
    cylinder(x,y+3.3,z,1.72,3.3,1.72,"#452e31");
    for(let j=0;j<6;j++) cylinder(x,y+1.75+j*.61,z,1.76,.09,1.76,iron);
    roof(x,y+5.54,z,1.93,1.3,1.93,iron);
  }
  let n=0;
  for(const s of [-1,1]) {
    const start=s<0?-19.5:-9.5;
    const edges=[-28,start,start+13,start+26,21];
    for(let j=0;j<4;j++,n++){
      const width=edges[j+1]-edges[j], z=edges[j]+width/2;
      const shop=j===1||j===2;
      const rows=[5,4,6,3,4,5,3,6][n], top=5.5+rows*3.4, base=shop?5.5:0;
      const cols=Math.max(2,Math.round(width/2.6));
      facade(n,cols,rows,shop)(s*15,(top+base)/2,z,13,top-base,width);
      for(const level of [5.68,top-.64,top]){
        box(s*15,level,z,13.6,.32,width,iron);
        box(s*15,level+.13,z,13.76,.1,width,trim);
      }
      for(let k=0;k<width;k+=.62) box(s*8.27,top-.26,edges[j]+k+.16,.42,.51,.22,"#383445");
      if(n%2===0) tank(s*11.8,top,z);
      box(s*14,top+.83,z+1,4,1.66,2.5,"#242336");
      const pipeZ=edges[j]+.26;
      cylinder(s*8.37,(top+base)/2,pipeZ,.087,top-base,.087,iron);
      for(let k=0;k<rows;k++){
        const y=5.83+k*3.4;
        box(s*8.36,y,pipeZ,.24,.1,.24,trim);
        for(let l=0;l<cols;l++) box(s*8.41,y+.3,edges[j]+(l+.5)*width/cols,.32,.14,width/cols*.7,trim);
        if(!shop && n!==4) continue;
        const center=z+(n%2?1:-1)*1.06;
        box(s*7.88,y,center,1.43,.16,4.68,black);
        for(const h of [.28,1.09]) box(s*7.18,y+h,center,.07,.067,4.68,iron);
        for(let t=-10;t<=10;t++) box(s*7.18,y+.56,center+t*.23,.046,1.04,.046,black);
        for(const a of [-1,1]){
          box(s*7.84,y+1.09,center+a*2.3,1.34,.06,.06,iron);
          if(k<rows-1)box(s*(7.85+a*.34),y+1.7,center,.08,4.6,.12,iron,k%2?.74:-.74);
        }
        if(k<rows-1)for(let t=-5;t<=5;t++)
          box(s*7.85,y+1.7+t*.29,center+t*(k%2?.266:-.266),.7,.06,.28,iron);
      }
    }
  }
  function blade(s:number,z:number,label:string,color:string) {
    const h=label.length*1.12;
    const c=canvas(128,128*label.length);
    c.fillStyle="#160e26"; c.fillRect(0,0,128,h*128);
    c.strokeStyle=color;c.lineWidth=4;c.shadowBlur=17;c.shadowColor=color;
    c.strokeRect(9,9,110,label.length*128-18);
    c.font="bold 98px sans-serif"; c.textAlign="center";c.fillStyle=color;
    for(let i=0;i<label.length;i++){
      for(let k=0;k<3;k++)c.fillText(label[i],64,100+i*128,95);
      c.strokeStyle="#fff0df"; c.lineWidth=2;c.strokeText(label[i],64,100+i*128,95);
    }
    for(const y of [6.3,5.4+h])box(s*7.56,y,z,2,.11,.13,iron);
    box(s*6.48,5.84+h/2,z,1.22,h+.12,.45,iron);
    const sign=batch(cube,texture(c));
    for(const dir of [-1,1])sign(s*6.48,5.84+h/2,z+dir*.232,1.17,h,.012);
  }
  blade(-1,-18.8,"HOTEL","#ff384c");
  blade(1,-9,"PARK","#32dbff");

  blade(1,16,"BAR","#ff3075");

  // Office grids are shared by all distant blocks, including the cross streets.
  const offices=Array.from({length:5},(_,i)=>{
    const c=canvas(384,768);
    c.fillStyle=["#101326","#191d34","#25263a","#332837","#17172a"][i];
    c.fillRect(0,0,384,768);
    for(let x=0;x<384;x+=48) {
      c.fillStyle="#62617666"; c.fillRect(x,0,4,768);
      for(let y=0;y<768;y+=64){
        c.fillStyle="#090c1b"; c.fillRect(x+8,y+7,34,46);
        if(rand()<.43){
          c.fillStyle=pick(rand()<.67?warm:cool);
          c.fillRect(x+11,y+10,28,36);
          c.fillStyle="#12102c65";c.fillRect(x+11,y+16,28,30);
          c.fillRect(x+23,y+10,3,36);
        }
      }
    }
    return batch(cube,texture(c));
  });
  function block(x:number,z:number,w:number,d:number,h:number) {
    const i=Math.floor(rand()*offices.length);
    offices[i](x,h/2,z,w,h,d);
    box(x,h,z,w+.32,.54,d+.32,iron);
    if(rand()<.36)tank(x,h,z);
    else offices[(i+1)%5](x,h+2,z,w*.71,4,d*.74);
  }
  for(const side of [-1,1]){
    for(let i=-3;i<=3;i++)block(side*36,i*17,20,17,26+rand()*32);
    for(const dir of [-1,1]){
      for(let i=0;i<3;i++)
        block(side*16,dir*((dir<0?46:39)+16*i),15,16,16+rand()*22);
      block(side*12,dir*89,18,14,38+rand()*21);
    }
  }
  block(0,76,16,14,37);
  block(1,-89,20,14,34);
  // Stainless steel ribs, stacked illuminated chevrons and beacon.
  const x=-1.15,z=-68;
  offices[1](x,12,z,13,24,12);
  offices[2](x,28,z,9,8,9);
  for(const side of [-1,1]) {
    for(let i=0;i<3;i++) {
      box(x+side*(4.4+i*.88),12-i,z+5.98,.38,24-2*i,.4,"#827d80");
      box(x+side*(3.2+i*.48),28,z+4.55,.22,8,.2,"#cfa269");
    }
  }
  const beacon=new THREE.Color("#fff0cb").multiplyScalar(2.45);
  for(let i=0;i<7;i++){
    const y=32+i*1.38, r=4.35-i*.54;
    roof(x,y+1.5,z,r,3.5,r,"#868ca6");
    cylinder(x,y,z,r,.25,r,beacon);
    for(let j=-3;j<=3;j++){
      const theta=j*.398;
      roof(x+r*.86*Math.sin(theta),y+.65,z+r*.86*Math.cos(theta),r*.122,1.36,r*.122,beacon);
    }
  }
  roof(x,45,z,.57,9,.57,beacon);
  cylinder(x,49.5,z,.21,.4,.21,"#ff324e");
  // At each end the avenue terminates at a recessed brass and glass arcade.
  const lobby=canvas(256,512);
  lobby.fillStyle="#312635";lobby.fillRect(0,0,256,512);
  lobby.beginPath();
  lobby.arc(128,161,110,Math.PI,Math.PI*2);
  lobby.lineTo(238,512);lobby.lineTo(18,512);lobby.closePath();
  lobby.lineWidth=9;lobby.strokeStyle="#d09355";lobby.stroke();
  lobby.clip();
  const amber=lobby.createLinearGradient(0,0,0,512);
  amber.addColorStop(0,"#ae522c");amber.addColorStop(.44,"#fff0b5");
  amber.addColorStop(.8,"#ffbe70");amber.addColorStop(1,"#813e36");
  lobby.fillStyle=amber;lobby.fillRect(0,0,256,512);
  lobby.lineWidth=5;lobby.strokeStyle="#552c29";
  for(let k=0;k<=10;k++){
    lobby.beginPath();lobby.moveTo(128,161);
    lobby.lineTo(128+114*Math.cos(k*Math.PI/10),161-114*Math.sin(k*Math.PI/10));
    lobby.stroke();
  }
  lobby.fillStyle="#482835";
  for(let k=0;k<7;k++)lobby.fillRect(16+k*36.5,161,6,352);
  for(const v of [159,280,340,490])lobby.fillRect(0,v,256,9);
  const arch=batch(cube,texture(lobby));
  function arcade(cx:number,front:number,dir:number){
    box(cx,4,front-dir*.42,13,8,.88,"#2f2531");
    for(let i=-2;i<=2;i++){
      const ax=cx+i*2.5;
      arch(ax,3.67,front-dir*.96,2.48,6.9,.25);
      for(const side of [-1,1]){
        box(ax+side*1.19,3.6,front-dir*1.1,.16,7.2,.25,"#865546");
        box(ax+side*1.19,4,front-dir*1.23,.048,6,.03,"#ffcc82");
      }
    }
    box(cx,7.48,front-dir*.9,13,.48,1.14,"#77615c");
    box(cx,7.25,front-dir*1.5,13,.083,.09,"#ffda9a");
    box(cx,.02,front-dir*1.4,14,.27,4,"#655361");
    box(cx,3.24,front-dir*2,7.74,.61,2.38,iron);
    for(const h of [3,3.45])box(cx,h,front-dir*3.21,7.76,.067,.1,"#ffcc7b");
    for(const s of [-1,1]) {
      cylinder(cx+s*3.6,1.5,front-dir*2.9,.107,3,.107,"#b07f4c");
      box(cx+s*5,.47,front-dir*2,.83,.86,.83,iron);
      roof(cx+s*5,1.86,front-dir*2,.63,2.52,.63,"#122323");
    }
  }
  arcade(-1.15,-62,-1);
  arcade(0,69,1);

  // Neon corner shops wrap onto both streets. Individual strips are instanced
  // so the opposite intersections reuse the same lettering and window lights.
  function frontage(label:string,light:string,window:string,closed:boolean){
    const c=canvas(768,256);
    c.fillStyle="#191725";c.fillRect(0,0,768,256);
    c.fillStyle=light;c.shadowBlur=15;c.shadowColor=light;
    c.fillRect(0,8,768,3);c.fillRect(0,61,768,3);
    c.font="bold 42px sans-serif";c.textAlign="center";
    c.fillText(label,384,50,692);
    c.shadowBlur=0;
    for(let i=0;i<8;i++) {
      const px=96*i;
      if(closed&&i!==3){
        c.fillStyle="#433c49";c.fillRect(px+2,76,92,180);
        c.fillStyle="#161526";
        for(let y=76;y<256;y+=6)c.fillRect(px+2,y,92,2);
        continue;
      }
      const glass=c.createLinearGradient(0,78,0,222);
      glass.addColorStop(0,"#2e1f33");glass.addColorStop(.42,window);glass.addColorStop(1,"#301e2d");
      c.fillStyle=glass;c.fillRect(px+5,76,86,i===3?180:134);
      c.fillStyle="#211b2a";c.fillRect(px,106,94,5);
      c.fillRect(px+45,76,3,40);
      if(i===3){
        c.fillStyle="#d9ad84";c.fillRect(px+12,153,4,40);
      } else {
        c.fillRect(px+45,110,2,20);
        c.fillStyle="#fff2b7";c.fillRect(px+29,129,34,7);
        c.fillStyle="#251324";c.fillRect(px+8,179,78,5);
        for(let j=0;j<7;j++)c.fillRect(px+8+10*j,179,6,-rand()*16);
        c.fillStyle=light;c.fillRect(px,219,96,3);
      }
    }
    return batch(cube,texture(c));
  }
  const shopfronts=[
    frontage("B R O A D W A Y    ★    D I N E R","#ff4676","#ffc77e",false),
    frontage("R A D I O   •   T V","#7facca","#8c8ea5",true),
    frontage("C H E L S E A    B I L L I A R D S","#48f4db","#5daca9",false),
    frontage("F I N E    T A I L O R I N G","#cd9463","#e6a460",true)
  ];
  const flare=canvas(96,96);
  const falloff=flare.createRadialGradient(48,48,0,48,48,48);
  falloff.addColorStop(0,"#fff1cdde");
  falloff.addColorStop(.21,"#ffae574a");
  falloff.addColorStop(1,"#ff6f2800");
  flare.fillStyle=falloff;flare.fillRect(0,0,96,96);
  const halos=new THREE.InstancedMesh(new THREE.PlaneGeometry(3.8,3.8),
    new THREE.MeshBasicMaterial({map:texture(flare),transparent:true,depthWrite:false,
      blending:THREE.AdditiveBlending,side:THREE.DoubleSide}),12);
  group.add(halos);
  let lamp=0;
  for(const dir of [-1,1]){
    const start=dir<0?38:31;
    for(const s of [-1,1]){
      const base=(dir<0?0:2)+(s>0?1:0);
      box(s*15,-.077,dir*(start+20),20,.15,43,"#353346");
      box(s*5,-.039,dir*(start+20),.15,.18,43,"#686376");
      shopfronts[base](s*16,2.5,dir*(start-.045),15,5,.13);
      box(s*16,3.72,dir*(start-.48),15,.23,1,iron);
      box(s*16,5.16,dir*(start-.18),15,.32,.51,trim);
      for(let i=0;i<3;i++){
        const cz=dir*(start+8+i*16);
        shopfronts[(base+i)%4](s*8.44,2.5,cz,.16,5,16);
        box(s*8.21,5.16,cz,.72,.34,16,trim);
        box(s*7.96,3.72,cz,1.22,.23,16,iron);
        for(const t of [-6,-2,2,6])
          box(s*7.86,3.59,cz+t,.52,.07,1.44,"#ffdc9c");
        for(const t of [-7.84,0,7.84])box(s*8.24,1.79,cz+t,.52,3.58,.28,"#57485b");
        const lampZ=dir*(start+1.7+i*11);
        cylinder(s*5.6,2.95,lampZ,.071,5.9,.071,"#292432");
        cylinder(s*5.6,.5,lampZ,.174,1,.174,iron);
        box(s*4.82,5.84,lampZ,1.65,.1,.15,"#473a42");
        box(s*3.9,5.78,lampZ,.85,.24,.55,iron);
        box(s*3.9,5.62,lampZ,.76,.13,.52,"#ffdfa1");
        halos.setMatrixAt(lamp++,new THREE.Matrix4().makeTranslation(s*3.9,5.62,lampZ-dir*.3));
      }
      for(let k=0;k<3;k++){
        const px=s*(5.91+k*.69);
        box(px,.55,start*dir,.24,1,.34,iron);
        box(px,.91,start*dir,.62,.73,.52,["#633540","#354468","#715336"][k]);
        box(px,.86,(start-.27)*dir,.48,.44,.03,"#9492a1");
        box(px,.95,(start-.29)*dir,.41,.11,.02,iron);
      }
    }
  }
  batches.forEach(flush=>flush());
}
