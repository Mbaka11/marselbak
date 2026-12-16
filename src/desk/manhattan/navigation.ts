import { blockers } from "./props";
import { poles } from "./pavement";
import { clamp } from "./places";

export type Point = { x: number; z: number };
const parked = [[-3.6,5.7],[3.65,-15]];
const obstacles = [...blockers,...poles.map(([x,z])=>[x,z,.17])];
const minX=-7.7,maxX=7.7,minZ=-26,maxZ=18;
const radius=.27;

export function clear(x:number,z:number) {
  if(x<minX || x>maxX || z<minZ || z>maxZ) return false;
  for (const [a,b] of parked) if (Math.abs(x-a)<1.29 && Math.abs(z-b)<2.91) return false;
  for (const [a,b,r] of obstacles) if ((x-a)**2+(z-b)**2<(r+radius)**2) return false;
  return true;
}

// Route clicks around the parked cars and street furniture. A small visibility
// graph is built only for obstructed walks, never during the animation loop.
function visible(a:Point,b:Point){
  const dx=b.x-a.x,dz=b.z-a.z,steps=Math.ceil(Math.hypot(dx,dz)*8);
  for(let i=1;i<=steps;i++) if(!clear(a.x+dx*i/steps,a.z+dz*i/steps)) return false;
  return true;
}
const corners:Point[]=[];
for(const [x,z] of parked) for(const i of [-1,1]) for(const j of [-1,1])
  corners.push({x:x+1.45*i,z:z+3.08*j});
for(const [x,z,r] of obstacles) for(const s of [-1,1])
  corners.push({x:x+(r+.56)*s,z});
for(const x of [-6.7,0,6.7]) for(let z=-25;z<=18;z+=6) corners.push({x,z});

let paths: {index:number;d:number}[][] | undefined;
const length=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z);
export function route(from:Point, to:Point):Point[] {
  const x=clamp(to.x,minX,maxX),z=clamp(to.z,minZ,maxZ);
  let end={x,z};
  if(!clear(x,z)) {
    // A click on a car or a lamp finishes at its nearest accessible edge.
    const d=length(from,end);
    for(let i=.1;i<d;i+=.1){
      end={x:x+(from.x-x)*i/d,z:z+(from.z-z)*i/d};
      if(clear(end.x,end.z))break;
    }
    if(!clear(end.x,end.z))return [];
  }
  if(visible(from,end))return [end];
  paths??=corners.map((a,i)=>corners.flatMap((b,index)=>
    i!==index && length(a,b)<12 && visible(a,b)?[{index,d:length(a,b)}]:[]));
  const dist=corners.map(p=>visible(from,p)?length(from,p):Infinity);
  const parent=corners.map(()=>-1);
  const seen=new Set<number>();
  let limit=Infinity,finish=-1;
  for(;;) {
    let best=limit,i=-1;
    for(let j=0;j<dist.length;j++){
      if(!seen.has(j) && dist[j]<best) {i=j;best=dist[j]}
    }
    if(i===-1)break;
    seen.add(i);
    const total=best+length(corners[i],end);
    if(total<limit && visible(corners[i],end)) {limit=total;finish=i}
    for(const {index,d} of paths[i]) {
      if(best+d<dist[index]) {dist[index]=best+d;parent[index]=i}
    }
  }
  if(finish===-1)return [];
  const steps=[end];
  for(let i=finish;i!==-1;i=parent[i])steps.unshift(corners[i]);
  return steps;
}
