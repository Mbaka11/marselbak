import * as T from "three";
import { stops } from "./places";

// Both surfaces use the same reflection pass. The texture is sampled in world
// space so the puddles stay attached to the asphalt when the camera turns.
function grit() {
  const n = 256;
  let seed = 189;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const data = new Uint8Array(n*n*4);
  const noise = Float32Array.from({ length:n*n }, rand);
  const sample = (x:number,y:number) => noise[(x & 255) + (y & 255)*n];
  function smooth(x:number,y:number,scale:number) {
    const a = x % scale / scale, b = y % scale / scale;
    const i = x - a * scale, j = y - b * scale;
    return (1-b)*((1-a)*sample(i,j)+a*sample(i+scale,j))
      + b*((1-a)*sample(i,j+scale)+a*sample(i+scale,j+scale));
  }
  for (let y=0; y<n; y++) for (let x=0; x<n; x++) {
    const i = (y*n+x)*4;
    data[i] = 255*(smooth(x,y,32)*.44+smooth(x,y,16)*.26+smooth(x,y,8)*.17+smooth(x,y,4)*.13);
    data[i+1] = 255*rand();
    data[i+2] = 255*rand();
    data[i+3] = 255;
  }
  const tex = new T.DataTexture(data,n,n);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.generateMipmaps = true;
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.needsUpdate = true;
  return tex;
}

// Soft pools of colour below the windows and street lamps. Bake once instead
// of evaluating dozens of dynamic lights per pixel on the road.
export function pavement(mirror:T.Texture) {
  const canvas = document.createElement("canvas");
  canvas.width = 256; canvas.height = 768;
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#000";
  c.fillRect(0,0,256,768);
  c.setTransform(12,0,0,12,128,384);
  c.globalCompositeOperation = "lighter";
  function pool(x:number,z:number,rx:number,rz:number,color:string){
    c.save(); c.translate(x,z); c.scale(rx,rz);
    const gradient = c.createRadialGradient(0,0,0,0,0,1);
    gradient.addColorStop(0,color);
    gradient.addColorStop(1,"transparent");
    c.fillStyle=gradient; c.fillRect(-1,-1,2,2); c.restore();
  }
  for (const stop of stops) {
    const color = {dorsia:"#ff5526",video:"#ff2599",atm:"#21cc98",office:"#88a6fa"}[stop.id];
    pool(stop.x,stop.z,8,8,color+"95");
    for(const dz of [-3,3]) pool(stop.x,stop.z+dz,5,4,color+"60");
  }
  for(const [x,z] of poles) pool(x*.72,z,5,7,"#ffb16689");
  const pools = new T.CanvasTexture(canvas);
  pools.flipY = false;
  const material = new T.ShaderMaterial({
    uniforms: {
      reflection:{value:mirror}, grain:{value:grit()}, pools:{value:pools},
      size:{value:new T.Vector2()}, time:{value:0},
      fog:{value:new T.Color()}, density:{value:0.014}
    },
    vertexShader: `
      varying vec3 world;
      void main(){
        world=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader: `
      varying vec3 world;
      uniform sampler2D reflection,grain,pools;
      uniform vec2 size;
      uniform float time,density;
      uniform vec3 fog;

      float stripe(float d,float w){
        float aa=clamp(fwidth(d)*.6,.002,.06);
        return 1.-smoothstep(w-aa,w+aa,abs(d));
      }
      void main(){
        vec2 p=world.xz;
        vec2 uv=gl_FragCoord.xy/size;
        uv.y=1.-uv.y;
        float dist=length(world-cameraPosition);
        float walk=step(-.04,world.y);
        vec3 g=texture2D(grain,p*.19).rgb;
        vec3 fine=texture2D(grain,p*.58).rgb;
        float depth=smoothstep(.24,.78,g.x*.65+texture2D(grain,p*.067).x*.35);
        float ripple=sin(p.y*31.+time*2.+g.x*19.);
        float rough=mix(.012,.002,depth);
        uv+=vec2(g.y-.5,(g.x-.5)*6.+(fine.z-.5)*3.+ripple*.25)*rough;
        // Rain strikes the wettest parts of the pavement. Derive a staggered
        // set of rings from the grain map, without spawning splash objects.
        vec2 cell=p*1.45;
        vec3 offset=texture2D(grain,(floor(cell)+.5)/256.,-4.).rgb;
        vec2 drop=fract(cell)-.5-(offset.yz-.5)*.48;
        float age=fract(time*1.6+offset.x*7.);
        float ring=1.-smoothstep(.0,.037,abs(length(drop)-age*.23));
        ring*=depth*(1.-age)*(1.-smoothstep(3.,10.,dist));
        uv+=drop*ring*.084;
        uv.y+=walk*.14/max(1.,dist);
        vec2 spread=vec2(rough*.26,rough*1.4);
        vec3 reflected=texture2D(reflection,uv).rgb*.46
          +.27*(texture2D(reflection,uv+spread).rgb+texture2D(reflection,uv-spread).rgb);

        vec3 base=mix(vec3(.009,.014,.025),vec3(.054,.060,.083),walk);
        vec2 seams=abs(fract((p+vec2(.24,0.))/1.55)-.5)*1.55;
        float joints=max(stripe(seams.x,.012),stripe(seams.y,.012))*walk;
        float curb=stripe(abs(p.x)-4.97,.092)*walk;
        float edge=stripe(abs(p.x)-4.65,.09);
        float paint=stripe(abs(p.x)-.105,.045);
        float cross=max(stripe(p.y+25.5,1.6),stripe(p.y-18.6,1.6));
        float white=max(stripe(abs(p.x)-4.02,.055),cross*stripe(fract(p.x+.5)-.5,.28));
        float road=(1.-walk)*step(-23.8,p.y)*step(p.y,16.9);
        float wear=smoothstep(.05,.68,fine.x*.66+g.y*.34);
        base+=vec3(.31,.176,.038)*paint*wear*road;
        base+=vec3(.16,.17,.19)*white*wear*max(road,cross*(1.-walk));
        base+=vec3(.052,.046,.045)*curb;
        float wet=(.17+.5*depth)*mix(1.,.48,walk);
        vec2 lp=p*vec2(12./256.,12./768.)+.5;
        vec3 light=texture2D(pools,lp).rgb;
        light*=1.-smoothstep(.43,.5,max(abs(lp.x-.5),abs(lp.y-.5)));
        base=(base+light*light*.21)*(.46+.79*fine.y+.3*g.x);
        base+=reflected*wet*(.62+.58*g.y)+vec3(.045,.060,.095)*ring;
        base*=1.-max(joints*.74,edge*.56);
        base*=1.-walk*smoothstep(7.5,8.65,abs(p.x))*.84;
        float ff=1.-exp(-density*density*dist*dist);
        gl_FragColor=vec4(mix(base,fog,ff),1.);
        #include <colorspace_fragment>
      }`
  });
  const ground=new T.Group();
  const slab=new T.PlaneGeometry(1,1);
  function plane(x:number,y:number,z:number,w:number,l:number){
    const mesh=new T.Mesh(slab,material);
    mesh.position.set(x,y,z); mesh.scale.set(w,l,1); mesh.rotation.x=-Math.PI/2;
    ground.add(mesh);
  }
  plane(0,-.14,0,300,300);
  for(const side of [-1,1]) plane(side*6.71,0,-3.5,3.82,49);
  return {ground, uniforms:material.uniforms};
}

export const poles = [[-5.1,8.75],[5.1,4.2],[-5.1,-6.9],[5.1,-10.8],[-5.1,-21.8],[5.1,17.1]] as const;
