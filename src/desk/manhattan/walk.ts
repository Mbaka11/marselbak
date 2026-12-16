import { Box3, Ray, Vector3 } from "three";
import { streetRenderer } from "./render";
import { clear, route, type Point } from "./navigation";
import { clamp, initial, stops, type Stop, type Place } from "./places";

type Events = {
  enter: (id:Place)=>void;
  prompt: (stop:Stop|null)=>void;
  guide: (stop:Stop|null)=>void;
  moved: ()=>void;
  step: ()=>void;
  lost: ()=>void;
};

export function walk(canvas:HTMLCanvasElement, events:Events, reduced:boolean) {
  const view=streetRenderer(canvas);
  const {camera}=view;
  const player={...initial};
  const keys=new Set<string>();
  const axes={x:0,y:0};
  let pitch=.075;
  let t=0, last=0, raf=0, paused=false, dirty=true, started=false;
  let focus:Stop|null=null, goal:Stop|null=null;
  let path:Point[]=[];
  let arrival=0;
  let stride=0;
  let drag:{id:number;x:number;y:number;yaw:number;pitch:number;moved:boolean}|null=null;
  const abort=new AbortController();
  const {signal}=abort;
  const resize=new ResizeObserver(()=>{view.resize();dirty=true});
  resize.observe(canvas);
  const noteMovement=()=>{
    if(!started){started=true;events.moved()}
  };
  const cancelTrip=()=>{
    if(goal)events.guide(null);
    goal=null;path=[];arrival=0;
  };
  function travel(stop:Stop) {
    cancelTrip();
    noteMovement();
    const end={x:Math.sign(stop.x)*4.15,z:stop.z};
    path=route(player,end);
    goal=stop;
    events.guide(stop);
    if(reduced || !path.length){
      Object.assign(player,end);
      player.yaw=-Math.sign(stop.x)*Math.PI/2;
      pitch=.14;
      path=[];dirty=true;
    }
  }

  // The perpendicular signs and the canopy project well out over the curb.
  // Their silhouettes must take precedence over the distant facade behind them.
  const targets=stops.flatMap(stop=>{
    const side=Math.sign(stop.x);
    function zone(a:number,b:number,y:number,h:number,z:number,d:number) {
      const box=new Box3().setFromCenterAndSize(
        new Vector3(side*(a+b)/2,y,z),new Vector3(b-a,h,d));
      return {box,stop};
    }
    const boxes=[zone(8.18,8.52,2.75,5.5,stop.z,13)];
    if(stop.id!=="office")boxes.push(zone(5.91,8.5,4.24,1.28,stop.z-3.89,.32));
    if(stop.id==="dorsia")boxes.push(zone(5.75,8.5,3.15,.79,stop.z,3.63));
    if(stop.id==="atm")boxes.push(zone(7.9,8.5,1.34,2.68,stop.z,1.65));
    return boxes;
  });
  const ray=new Ray();
  const hit=new Vector3();
  function pick(x:number,y:number){
    const bounds=canvas.getBoundingClientRect();
    ray.origin.copy(camera.position);
    ray.direction.set(2*(x-bounds.left)/bounds.width-1,1-2*(y-bounds.top)/bounds.height,.5);
    ray.direction.unproject(camera).sub(camera.position).normalize();
    let depth=Infinity;
    let shop:Stop|undefined;
    for(const target of targets){
      if(!ray.intersectBox(target.box,hit))continue;
      const d=hit.distanceToSquared(ray.origin);
      if(d<depth){depth=d;shop=target.stop}
    }
    return shop;
  }
  function point(x:number,y:number){
    const shop=pick(x,y);
    if(shop) {
      if(focus===shop) events.enter(shop.id);
      else travel(shop);
      return;
    }
    cancelTrip();
    const d=clamp((camera.position.y+.08)/Math.max(-ray.direction.y,.02),.2,13);
    path=route(player,{x:player.x+ray.direction.x*d,z:player.z+ray.direction.z*d});
    noteMovement();
  }
  canvas.addEventListener("pointerdown",e=>{
    if(paused || e.button!==0 || drag)return;
    canvas.focus({preventScroll:true});
    canvas.style.cursor="";
    canvas.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:player.yaw,pitch,moved:false};
  },{signal});
  canvas.addEventListener("pointermove",e=>{
    if(!drag && !paused && e.pointerType==="mouse"){
      canvas.style.cursor=pick(e.clientX,e.clientY)?"pointer":"";
      return;
    }
    if(!drag || e.pointerId!==drag.id || paused)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.moved && Math.abs(dx)+Math.abs(dy)<5)return;
    if(!drag.moved) {cancelTrip();noteMovement();drag.moved=true}
    const scale=2.5/clamp(canvas.clientWidth,420,960);
    player.yaw=drag.yaw+dx*scale;
    pitch=clamp(drag.pitch+dy*scale,-.93,1.15);
    dirty=true;
  },{signal});
  canvas.addEventListener("pointerup",e=>{
    if(drag?.id!==e.pointerId)return;
    const moved=drag.moved;
    drag=null;
    if(!moved && !paused)point(e.clientX,e.clientY);
  },{signal});
  canvas.addEventListener("lostpointercapture",e=>{if(e.pointerId===drag?.id)drag=null},{signal});
  const directions=["KeyW","KeyA","KeyS","KeyD","KeyQ","KeyZ","ArrowUp","ArrowDown","ArrowLeft","ArrowRight","ShiftLeft","ShiftRight"];
  window.addEventListener("keydown",e=>{
    if(paused || e.ctrlKey || e.altKey || e.metaKey)return;
    if(e.code==="KeyE" && !e.repeat && focus) {
      e.preventDefault(); events.enter(focus.id); return;
    }
    if(!directions.includes(e.code))return;
    e.preventDefault();cancelTrip();noteMovement();
    keys.add(e.code);
  },{signal});
  canvas.addEventListener("wheel",e=>{
    if(paused || e.ctrlKey || !e.deltaY)return;
    e.preventDefault();
    const step=clamp(e.deltaY*(e.deltaMode===0?.017:.56),-4,4);
    const from=goal?player:(path[path.length-1]??player);
    cancelTrip();noteMovement();
    path=route(player,{x:from.x-Math.sin(player.yaw)*step,z:from.z-Math.cos(player.yaw)*step});
  },{signal,passive:false});
  window.addEventListener("keyup",e=>{keys.delete(e.code)},{signal});
  function reset() {
    keys.clear();axes.x=axes.y=0;drag=null;last=0;
  }
  window.addEventListener("blur",reset,{signal});
  canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();events.lost()},{signal});
  function setStick(x:number,y:number) {
    if(x||y){cancelTrip();noteMovement()}
    axes.x=x;
    axes.y=y;
  }
  const pressed=(...codes:string[])=>Number(codes.some(c=>keys.has(c)));
  function update(dt:number){
    const beforeX=player.x,beforeZ=player.z;
    const dx=pressed("KeyD")-pressed("KeyA","KeyQ")+axes.x;
    const dz=pressed("KeyW","KeyZ","ArrowUp")-pressed("KeyS","ArrowDown")-axes.y;
    const turn=pressed("ArrowLeft")-pressed("ArrowRight");
    if(dx||dz||turn) {
      player.yaw+=turn*dt*2.04;
      const a=player.yaw;
      const step=(pressed("ShiftLeft","ShiftRight")?6:3.55)*dt/Math.max(1,Math.hypot(dx,dz));
      const x=player.x+step*(Math.cos(a)*dx-Math.sin(a)*dz);
      const z=player.z-step*(Math.cos(a)*dz+Math.sin(a)*dx);
      if(clear(x,player.z))player.x=x;
      if(clear(player.x,z))player.z=z;
      dirty=true;
    }else if(path.length) {
      const next=path[0];
      const x=next.x-player.x,z=next.z-player.z;
      const d=Math.hypot(x,z);
      const k=Math.min(1,dt*(goal?7.8:4.8)/Math.max(d,.00001));
      player.x+=x*k;player.z+=z*k;
      if(k===1)path.shift();
      dirty=true;
    }
    if(goal){
      const target=Math.atan2(player.x-goal.x,player.z-goal.z);
      const angle=target-player.yaw;
      const k=1-Math.exp(-dt*6.5);
      player.yaw+=Math.atan2(Math.sin(angle),Math.cos(angle))*k;
      pitch+=(.155-pitch)*k;
      dirty=true;
      if(!path.length){
        arrival+=dt;
        if(arrival>.48){
          const place=goal.id;
          cancelTrip();
          events.enter(place);
        }
      }
    }
    stride+=Math.hypot(player.x-beforeX,player.z-beforeZ);
    if(stride>.96){events.step();stride=0}
    const front=stops.find(stop=>{
      const dx=player.x-stop.x,dz=player.z-stop.z;
      const d=Math.hypot(dx,dz);
      return d<5.9 && (dx*Math.sin(player.yaw)+dz*Math.cos(player.yaw))>d*.56;
    })??null;
    if(front!==focus){focus=front;events.prompt(focus)}
  }
  function tick(now:number){
    const elapsed=last?(now-last)/1000:0;
    last=now;
    const dt=Math.min(.08,elapsed);
    if(!reduced)t+=dt;
    update(dt);
    if(dirty || !reduced) {
      const eye=1.54+.14*clamp((Math.abs(player.x)-4.6)/.42,0,1);
      camera.position.set(player.x,eye,player.z);
      camera.rotation.set(pitch,player.yaw,0,"YXZ");
      if(!reduced && elapsed>0 && elapsed<.45)view.adapt(elapsed);
      view.paint(t,reduced);
      dirty=false;
    }
    if(!paused && !document.hidden)raf=requestAnimationFrame(tick);
  }
  function schedule(){
    cancelAnimationFrame(raf);
    reset();
    if(!paused && !document.hidden)raf=requestAnimationFrame(tick);
  }
  document.addEventListener("visibilitychange",schedule,{signal});
  tick(performance.now());
  return {
    player,
    setStick,
    travel,
    pause(value:boolean) {
      paused=value;
      if(paused)cancelTrip();
      schedule();
    },
    dispose(){
      paused=true;
      cancelAnimationFrame(raf);
      abort.abort();
      resize.disconnect();
      view.dispose();
    }
  };
}
export type Walk = ReturnType<typeof walk>;
