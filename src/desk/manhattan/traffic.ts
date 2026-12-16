import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

// Separate the light falloff from the painted atlas so minification never
// samples the edge of a window across a projected headlight.
function coachwork() {
  const sheet=document.createElement("canvas");
  sheet.width=1024; sheet.height=1024;
  const c=sheet.getContext("2d")!;
  c.fillStyle="white"; c.fillRect(0,0,512,512);
  c.textAlign="center";
  function label(text:string,y:number,size:number,bg:string,ink:string){
    c.fillStyle=bg; c.fillRect(0,y,512,128);
    c.font="900 "+size+"px Arial"; c.fillStyle=ink;
    c.fillText(text,256,y+64+size*.35,470);
  }
  label("7K46    TAXI",0,86,"#fff4ca","#231421");
  label("N Y C   •   T A X I",128,58,"#eda016","#211520");
  label("CLUB   METRO",256,76,"#3b163f","#ffc8e0");
  // Keep an unprinted swatch for the vertex-coloured body and chrome.
  c.fillStyle="#fff"; c.fillRect(0,384,512,128);
  for(let i=0;i<2;i++){
    const x=26+i*248;
    c.fillStyle="#ffa848";c.fillRect(x,388,226,120);
    c.fillStyle="#1b2137";c.font="bold 22px Arial";c.fillText("NEW YORK",x+113,418);
    c.font="bold 62px monospace";c.fillText(i?"1DL 274":"7K46",x+113,482,203);
  }
  // Four panes of dark glass, each reflecting a slightly different skyline.
  for(let i=0;i<4;i++){
    c.save();c.translate(512,256*i);
    const tint=c.createLinearGradient(0,0,0,256);
    tint.addColorStop(0,"#62718f");tint.addColorStop(.68,"#253041");tint.addColorStop(1,"#111328");
    c.fillStyle=tint;c.fillRect(0,0,512,256);
    for(let x=0;x<512;x+=55){
      const y=62+Math.abs(Math.sin(x*.271+i))*117;
      c.fillStyle="#141a2aab";c.fillRect(x,y,56,256-y);
      for(let k=0;k<3;k++)for(let j=0;j<8;j++){
        if(Math.sin(x+8*j+5*k+i)<.42)continue;
        c.fillStyle=(x%2?"#f7ba775e":"#abcfff46");
        c.fillRect(x+4+k*17,y+7+19*j,10,9);
      }
    }
    c.fillStyle="#c0cee028";
    c.beginPath();c.moveTo(41,235);c.lineTo(224,6);c.lineTo(326,6);c.lineTo(143,235);c.fill();
    c.fillStyle="#0b0e18";
    if(i<2)c.fillRect(255,0,15,256);
    c.strokeStyle="#101526";c.lineWidth=32;c.strokeRect(0,0,512,256);
    c.restore();
  }
  const beam=document.createElement("canvas");
  beam.width=beam.height=128;
  const light=beam.getContext("2d")!;
  const glow=light.createRadialGradient(64,64,0,64,64,62);
  glow.addColorStop(0,"#ffffffff");glow.addColorStop(.37,"#ffffff65");
  glow.addColorStop(1,"#ffffff00");
  light.fillStyle=glow;light.fillRect(0,0,128,128);
  const map=new T.CanvasTexture(sheet);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  return {map,falloff:new T.CanvasTexture(beam)};
}

export function traffic(scene:T.Scene):(timeSeconds:number)=>void {
  const {map,falloff}=coachwork();
  const solid=new T.MeshBasicMaterial({map,vertexColors:true});
  const blend=new T.MeshBasicMaterial({map:falloff,vertexColors:true,transparent:true,depthWrite:false});
  function model(taxi:boolean){
    const parts:T.BufferGeometry[]=[], effects:T.BufferGeometry[]=[];
    function put(g:T.BufferGeometry,x:number,y:number,z:number,color:string,tile=-1){
      const uv=g.getAttribute("uv"), normal=g.getAttribute("normal");
      const rgb=new T.Color(color);
      const colors=[];
      for(let i=0;i<uv.count;i++){
        const enamel=color===body || color===dark;
        const vertical=Math.sign(g.getAttribute("position").getY(i));
        const shade=tile<0 ? .75+.31*normal.getY(i)+.07*normal.getX(i)
          +(enamel ? .18*vertical*(1-Math.abs(normal.getY(i))) : 0) : 1;
        colors.push(rgb.r*shade,rgb.g*shade,rgb.b*shade);
        if(tile<0)uv.setXY(i,.011,.566);
        else if(tile===5){
          const pane=normal.getX(i)>.5?0:normal.getX(i)<-.5?1:normal.getZ(i)>.5?2:3;
          uv.setXY(i,.506+.488*uv.getX(i),1-(pane+.98-.96*uv.getY(i))/4);
        }
        else if(tile===3)uv.setXY(i,(taxi ? .026 : .268)+.215*uv.getX(i),.508+.112*uv.getY(i));
        else if(tile!==4)uv.setXY(i,.005+.49*uv.getX(i),1-(tile+.98-.96*uv.getY(i))/8);
      }
      g.setAttribute("color",new T.Float32BufferAttribute(colors,3));
      (tile===4?effects:parts).push(g.translate(x,y,z));
    }
    function box(x:number,y:number,z:number,w:number,h:number,d:number,col:string){
      put(new T.BoxGeometry(w,h,d),x,y,z,col);
    }
    function panel(x:number,y:number,z:number,w:number,h:number,angle:number,tile:number){
      put(new T.PlaneGeometry(w,h).rotateY(angle),x,y,z,"white",tile);
    }
    function pool(x:number,z:number,w:number,d:number,col:string){
      put(new T.PlaneGeometry(w,d).rotateX(-Math.PI/2),x,.008,z,col,4);
    }
    const body=taxi?"#f7aa19":"#263a60", dark=taxi?"#b35a14":"#141e39";
    const chrome="#c1c8d7", rubber="#0a0a13", half=Math.PI/2;
    pool(0,0,3.6,8,"#050510");
    for(const z of [-1.44,0,1.44])pool(0,z,2.92,4.3,"#04050c");
    box(0,.255,0,1.67,.157,4.31,rubber);
    box(0,.47,0,1.76,.42,4.88,dark);
    box(0,.78,0,1.85,.36,4.96,body);
    box(0,.965,1.76,1.68,.05,1.3,body);
    box(0,.96,-1.98,1.67,.06,.89,body);
    // Raked windscreen and narrower roof on a full-size four-door cabin.
    const cabin=new T.BoxGeometry(1.74,.54,2.88);
    const p=cabin.getAttribute("position");
    for(let i=0;i<p.count;i++)if(p.getY(i)>0){
      p.setX(i,p.getX(i)*.86);p.setZ(i,p.getZ(i)*.68);
    }
    put(cabin,0,1.22,-.2,"white",5);
    for(const side of [-1,1]){
      const blade=new T.BoxGeometry(.652,.016,.02).rotateZ(.059).rotateX(-.706);
      put(blade,side*.364,1.033,1.19,rubber);
      put(new T.BoxGeometry(.36,.012,.018).rotateZ(.16).rotateX(-.706),side*.364-.1,1.018,1.216,rubber);
      box(side*.737,.997,1.84,.013,.014,1.1,taxi?"#ffcb62":"#526382");
    }
    box(0,1.505,-.2,1.54,.075,2.04,body);
    box(0,.774,2.49,.89,.34,.04,chrome);
    box(0,.774,2.514,.82,.28,.018,rubber);
    for(let i=-7;i<=7;i++)box(i*.053,.774,2.53,.019,.268,.018,chrome);
    for(const s of [-1,1]){
      box(0,.47,s*2.487,1.9,.155,.18,chrome);
      box(0,.46,s*2.57,1.86,.07,.035,rubber);
      box(0,.46,s*2.591,.365,.19,.018,rubber);
      panel(0,.46,s*2.602,.336,.171,s>0?0:Math.PI,3);
      box(s*.888,.479,0,.036,.064,4.83,chrome);
      box(s*.929,.929,0,.02,.03,4.89,chrome);
      box(s*.927,.648,0,.02,.057,4.92,rubber);
      box(s*.947,1.021,.86,.18,.049,.081,rubber);
      box(s*1.036,1.078,.87,.17,.118,.089,chrome);
      box(s*1.036,1.078,.822,.151,.101,.013,rubber);
      box(s*1.036,1.078,.813,.128,.079,.009,"#5d6d8d");
      box(s*.901,.529,0,.022,.028,4.72,taxi?"#f48a19":"#303856");
      for(const a of [-1,1]){
        const z=1.57*a;
        function wheel(x:number,r:number,width:number,col:string){
          put(new T.CylinderGeometry(r,r,width,20).rotateZ(half),s*x,.358,z,col);
        }
        wheel(.861,.358,.212,rubber);wheel(.966,.245,.009,"#595769");
        wheel(.968,.213,.01,chrome);wheel(.972,.162,.007,"#505366");
        wheel(.973,.101,.014,chrome);
        for(let i=0;i<10;i++){
          const angle=i*Math.PI/5;
          put(new T.BoxGeometry(.012,.045,.019).rotateX(angle),s*.98,.358+.137*Math.cos(angle),z+.137*Math.sin(angle),chrome);
        }
        pool(s*.86,z,1.2,1.34,"#000007");
        box(s*.934,.816,-.6+a*.56,.02,.043,.174,chrome);
        box(s*.932,.8,-.17+a*1.18,.01,.246,.015,dark);
        const post=new T.BoxGeometry(.065,.056,.737);
        post.lookAt(new T.Vector3(-.12*s,.54,-a*.46));
        put(post,s*.814,1.22,-.2+a*1.21,body);
        box(s*.68+a*.103,.788,2.505,.19,.178,.045,"#fff3c6");
      }
      put(new T.BoxGeometry(.059,.568,.105).rotateZ(.218*s),s*.817,1.216,-.176,rubber);
      box(s*.932,.78,-.17,.014,.35,.016,dark);
      box(s*.64,.79,-2.49,.53,.23,.047,rubber);
      box(s*.64,.79,-2.508,.5,.2,.022,"#ca1426");
      box(s*.469,.744,-2.521,.089,.073,.018,chrome);
      put(new T.PlaneGeometry(1.03,.58).rotateY(Math.PI),s*.64,.812,-2.553,"#ff2830",4);
      put(new T.PlaneGeometry(1.92,.167).rotateY(Math.PI),s*.64,.834,-2.555,"#ff6758",4);
      box(s*.64,.838,-2.522,.46,.071,.029,"#ff4141");
      box(s*.913,.743,2.378,.041,.096,.194,"#ff8c24");
      put(new T.PlaneGeometry(1.09,.77),s*.682,.79,2.554,"#ffe8ac",4);
      put(new T.PlaneGeometry(2.15,.131),s*.682,.79,2.56,"#fff8ce",4);
      pool(s*.63,3.8,2.3,5.2,"#706659");
      pool(s*.65,-2.57,1.12,1.69,"#80142c");
      if(taxi){
        panel(s*.936,.797,.493,.699,.201,s*half,1);
        panel(s*.215,1.75,-.2,1.03,.286,s*half,2);
        panel(0,1.75,-.2+s*.536,.415,.213,s>0?0:Math.PI,0);
      }
    }
    if(taxi) box(0,1.74,-.2,.425,.34,1.06,rubber);
    const car=new T.Group();
    car.add(new T.Mesh(mergeGeometries(parts),solid),new T.Mesh(mergeGeometries(effects),blend));
    return car;
  }
  const taxi=model(true), sedan=model(false);
  function place(base:T.Group,x:number,z:number,yaw:number){
    const car=base.clone();
    car.position.set(x,-.14,z);
    car.rotation.y=yaw;
    scene.add(car);
    return car;
  }
  place(taxi,-3.6,5.7,0);
  place(sedan,3.65,-15,Math.PI);
  const fleet=[-33,26].flatMap((z,i)=>[-1,1].map(dir=>({
    car:place(dir>0?taxi:sedan,0,z+dir*1.86,dir*Math.PI/2),
    dir, speed:dir>0?8.4:9.8, phase:24+i*19+dir*11
  })));
  function update(t:number){
    for(const {car,dir,speed,phase} of fleet)
      car.position.x=dir*((t*speed+phase)%52-26);
  }
  update(0);
  return update;
}
