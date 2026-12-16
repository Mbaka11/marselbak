import * as T from "three";
import { poles } from "./pavement";

function glowTexture() {
  const c=document.createElement("canvas");
  c.width=c.height=128;
  const g=c.getContext("2d")!;
  const glow=g.createRadialGradient(64,64,0,64,64,64);
  for(const [r,v] of [[0,1],[.07,.76],[.21,.35],[.54,.11],[1,0]]) glow.addColorStop(r,"rgba(255,255,255,"+v+")");
  g.fillStyle=glow;
  g.fillRect(0,0,128,128);
  return new T.CanvasTexture(c);
}

// A single batch of soft, depth-tested halos, also visible in puddles.
function streetLights(scene:T.Scene, map:T.Texture) {
  const cubes:T.Matrix4[]=[];
  const colors:T.Color[]=[];
  const points:number[]=[];
  const shades:number[]=[];
  const scales:number[]=[];
  function flare(x:number,y:number,z:number,color:number,size:number){
    points.push(x,y,z); shades.push(...new T.Color(color).toArray()); scales.push(size);
  }
  function box(x:number,y:number,z:number,w:number,h:number,d:number,color:number,angle=0) {
    const m = new T.Matrix4().makeRotationZ(angle).scale(new T.Vector3(w,h,d)).setPosition(x,y,z);
    cubes.push(m);
    colors.push(new T.Color(color));
  }
  const post=0x263041,metal=0x536377;
  for(const side of [-1,1]) box(4.82*side,-.07,-3.5,.065,.142,49,0x68697c);
  for(const [x,z] of poles){
    const s=Math.sign(x);
    box(x,2.7,z,.115,5.4,.115,post);
    box(x-s*.056,2.67,z+.053,.03,5.35,.021,metal);
    box(x,.44,z,.26,.87,.26,post);
    box(x,.108,z,.36,.21,.36,post);
    box(x,.87,z,.31,.045,.31,metal);
    box(x,4.85,z,.21,.26,.21,metal);
    box(x-s*.77,5.12,z,1.73,.075,.085,post,-s*.36);
    box(x-s*.93,5.4,z,1.98,.09,.1,metal);
    box(x-s*1.93,5.39,z,.86,.18,.48,post);
    box(x-s*1.93,5.285,z,.69,.086,.352,0xffeac0);
    flare(x-s*1.93,5.19,z,0xff9b42,3.1);
    flare(x-s*1.93,5.19,z,0xffeeb4,.91);
  }
  // The opposing one-way streets, crosswalks and stop lights bound the playable block.
  const signs=document.createElement("canvas");
  signs.width=1024; signs.height=256;
  const c=signs.getContext("2d")!;
  for(let i=0;i<2;i++){
    c.fillStyle="#095042"; c.fillRect(0,i*128,1024,128);
    c.strokeStyle="#dae6d2"; c.lineWidth=4; c.strokeRect(4,i*128+4,1016,120);
    c.fillStyle="#e6eee7"; c.font="bold 95px Arial"; c.textAlign="center";
    c.fillText(i?"E  52  ST":"E  51  ST",512,99+i*128);
  }
  for(const side of [-1,1]){
    const x=side*5.2, z=side===-1?-27.4:20.4;
    box(x,2.82,z,.19,5.64,.19,post);
    box(x*.5,5.58,z,5.35,.19,.19,metal);
    box(x*.72,5.09,z,2.28,.54,.1,0x122a31);
    const sign=new T.CanvasTexture(signs);
    sign.colorSpace=T.SRGBColorSpace;
    sign.repeat.y=.5; sign.offset.y=side<0?0:.5;
    const panel=new T.Mesh(new T.PlaneGeometry(2.24,.49),new T.MeshBasicMaterial({map:sign}));
    panel.position.set(x*.72,5.09,z-side*.061); panel.rotation.y=side<0?0:Math.PI;
    scene.add(panel);
    for(const sx of [0,x*.97]){
      box(sx,4.68,z,.57,1.68,.44,0xde8826);
      box(sx,4.68,z-side*.21,.49,1.58,.12,0x1e1c25);
      for(let j=0;j<3;j++){
        const h=5.18-.50*j;
        box(sx,h,z-side*.28,.32,.32,.03,j===0?0xff2b16:0x090e19);
        box(sx,h+.19,z-side*.38,.37,.045,.28,0x332630);
      }
      flare(sx,5.18,z-side*.41,0xff250e,2.5);
    }
  }
  const fixtures=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),cubes.length);
  cubes.forEach((m,i)=>{ fixtures.setMatrixAt(i,m); fixtures.setColorAt(i,colors[i]); });
  scene.add(fixtures);
  // Billboard quads avoid device point-size limits.
  const geom=new T.InstancedBufferGeometry();
  const plane=new T.PlaneGeometry();
  geom.index=plane.index;
  geom.setAttribute("position",plane.attributes.position); geom.setAttribute("uv",plane.attributes.uv);
  geom.setAttribute("center",new T.InstancedBufferAttribute(new Float32Array(points),3));
  geom.setAttribute("shade",new T.InstancedBufferAttribute(new Float32Array(shades),3));
  geom.setAttribute("extent",new T.InstancedBufferAttribute(new Float32Array(scales),1));
  const halos=new T.Mesh(geom,new T.ShaderMaterial({
    uniforms:{map:{value:map}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      attribute vec3 center,shade;
      attribute float extent;
      varying vec3 light;
      varying vec2 vUv;
      void main(){
        vec4 v = modelViewMatrix * vec4(center,1.);
        v.xy+=position.xy*extent;
        gl_Position=projectionMatrix*v;
        vUv=uv;light=shade;
      }
    `,
    fragmentShader:`
      uniform sampler2D map;
      varying vec2 vUv;
      varying vec3 light;
      void main(){
        gl_FragColor=vec4(light,texture2D(map,vUv).a*.83);
        #include <colorspace_fragment>
      }`
  }));
  halos.frustumCulled=false;
  scene.add(halos);
}

export function atmosphere(scene:T.Scene) {
  const map=glowTexture();
  streetLights(scene,map);
  // A single sky dome: dusk at the horizon, deep ink overhead.
  const sky=new T.Mesh(new T.SphereGeometry(205,24,16),new T.ShaderMaterial({
    side:T.BackSide, depthWrite:false,
    vertexShader:`
      varying vec3 dir;
      void main(){
        dir=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 dir;
      void main(){
        vec3 d=normalize(dir);
        vec3 color=mix(vec3(.15,.095,.159),vec3(.011,.019,.060),smoothstep(-.06,.44,d.y));
        color=mix(color,vec3(.002,.004,.020),smoothstep(.33,.86,d.y));
        vec3 moon=normalize(vec3(.18,.685,-1.));
        float r=length(d-moon);
        color+=vec3(.30,.40,.55)*exp(-r*10.)+vec3(.74,.84,.90)*(1.-smoothstep(.025,.026,r));
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`
  }));
  sky.renderOrder=-1;
  scene.add(sky);
  const rainGeo=new T.BufferGeometry();
  const drops:number[]=[];
  for(let i=0;i<1250;i++){
    const x=Math.random()*17-8.5,z=Math.random()*26-13,t=Math.random();
    drops.push(x,t,z,x,t,z);
  }
  rainGeo.setAttribute("position",new T.Float32BufferAttribute(drops,3));
  const time={value:0};
  const rain=new T.LineSegments(rainGeo,new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{time},
    vertexShader:`
      uniform float time;
      varying float alpha;
      void main(){
        float tip=mod(float(gl_VertexID),2.);
        float t=fract(position.y+time*(1.35+.35*position.y));
        vec3 p=vec3(position.x+t*.76,7.-t*7.,mod(position.z-cameraPosition.z+13.,26.)-13.+cameraPosition.z);
        p+=vec3(.012,-.117,0.)*tip;
        float d=length(p-cameraPosition);
        alpha=(.19-.16*tip)*smoothstep(1.,4.,d)*(1.-smoothstep(7.,13.,d));
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying float alpha;
      void main(){gl_FragColor=vec4(.68,.81,.97,alpha);}
    `
  }));
  rain.frustumCulled=false;
  scene.add(rain);
  // Steam leaking from a roadside grate, drifting in the passing headlights.
  const clouds=Array.from({length:11},()=>{
    const sprite=new T.Sprite(new T.SpriteMaterial({map,color:0xb1bdce,depthWrite:false,transparent:true}));
    scene.add(sprite);return sprite;
  });
  function update(t:number,still:boolean){
    time.value=t;
    rain.visible=!still;
    for(let i=0;i<clouds.length;i++){
      const p=(t*.25+i/clouds.length)%1, s=clouds[i];
      s.position.set(4.36-.87*p+.14*Math.sin(i*9+t*2),-.15+2.2*p,1.9+Math.sin(i)*.23);
      s.scale.setScalar(.7+p*1.52);
      s.material.opacity=.17*(1-p);
    }
  }
  return {rain,update};
}
