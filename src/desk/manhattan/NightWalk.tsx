import { useEffect, useRef, useState, type PointerEvent } from "react";
import { useSettings } from "../../settings";
import { foley } from "./foley";
import { stops, initial, type Place, type Stop, type MapPoint } from "./places";
import type { Walk } from "./walk";
import Encounter from "./Encounter";
import "./walk.css";

type Lang="en"|"fr";
type Props = {lang: Lang; origin: DOMRect|null; onClose:()=>void; onDiscover:()=>void};
type Mode = "loading"|"street"|"map"|"offline"|Place;

function Directory({lang,visited,player,choose,back,offline}:{
  lang:Lang; visited:readonly Place[]; player:MapPoint; choose:(stop:Stop)=>void; back:()=>void; offline:boolean
}) {
  const fr=lang==="fr";
  return (
    <div className="mw-overlay">
      <section className="mw-directory">
        <div className="mw-map-top">
          <span>NYC &nbsp; / &nbsp; 1988</span>
          <button autoFocus onClick={back}>{offline?(fr?"Fermer":"Close"):(fr?"Retour":"Back")} ×</button>
        </div>
        <h2>Midtown East</h2>
        <p>{offline?(fr?"Mode plan · La 3D est indisponible sur cet appareil.":"Map mode · 3D is unavailable on this device."):(fr?"Choisis une adresse pour t’y rendre.":"Choose a destination to walk there.")}</p>
        <div className="mw-block">
          <svg className="mw-schematic" viewBox="0 0 320 360" role="img" aria-label={fr?"Plan de Park Avenue":"Park Avenue map"}>
            <defs><pattern id="mw-hatch" width="6" height="6" patternUnits="userSpaceOnUse">
              <path d="M0 6 6 0" stroke="#221b164d" strokeWidth="1"/>
            </pattern></defs>
            <path d="M0 0H320V360H0Z" fill="url(#mw-hatch)" />
            <path d="M0 34H320M0 326H320M160 0V360" stroke="#f0e7cf" strokeWidth="34" />
            <path d="M0 17H143V0M177 0V17H320M0 51H143V309H0M320 51H177V309H320M0 343H143V360M177 360V343H320" stroke="currentColor" fill="none" />
            <g textAnchor="middle"><text x="73" y="38">E 52 ST</text><text x="240" y="330">E 51 ST</text></g>
            <g fill="#a22723" transform={`translate(${160+player.x*1.68},${180+(player.z+3.5)*5.18}) rotate(${-player.yaw*180/Math.PI})`}>
              <circle r="11" fill="#a2272324"/><path d="M0 -9 6 7 0 4 -6 7Z"/>
            </g>
            <path d="m302 11-6 14 6-3 6 3z" fill="currentColor"/><text x="298" y="39">N</text>
          </svg>
          {stops.map(s=>
            <button key={s.id} className={`mw-address mw-${s.id}`} onClick={()=>choose(s)}>
              <strong>{s.name}{visited.includes(s.id)&&<i aria-label={fr?"Visité":"Visited"}> ✓</i>}</strong>
              <span>{s[lang]}</span>
            </button>
          )}
        </div>
        <div className="mw-legend"><span>◆ {fr?"Ta position":"You are here"}</span><span>{visited.length} / 4 &nbsp; {fr?"lieux visités":"visited"}</span></div>
      </section>
    </div>
  )
}

function Thumbstick({move}:{move:(x:number,y:number)=>void}){
  function drag(e:PointerEvent<HTMLDivElement>){
    if(!e.currentTarget.hasPointerCapture(e.pointerId))return;
    const r=e.currentTarget.getBoundingClientRect();
    const x=(e.clientX-r.left-r.width/2)/30, y=(e.clientY-r.top-r.height/2)/30;
    const k=1/Math.max(1,Math.hypot(x,y));
    e.currentTarget.style.setProperty("--stick",`translate(${x*k*28}px,${y*k*28}px)`);
    move(x*k,y*k);
  }
  return <div className="mw-stick" aria-hidden="true"
    onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);drag(e)}}
    onPointerMove={drag}
    onLostPointerCapture={e=>{e.currentTarget.style.removeProperty("--stick");move(0,0)}}><i/></div>
}

// Match the glass's crop while expanding it into the top layer. A uniform
// scale preserves the skyline even on a tall phone in portrait orientation.
function throughWindow(el:HTMLDialogElement, origin:DOMRect) {
  const w=el.clientWidth, h=el.clientHeight;
  const skyline=el.querySelector<HTMLElement>(".mw-skyline")!;
  const scale=Math.max(origin.width/skyline.offsetWidth,origin.height/skyline.offsetHeight);
  const x=origin.left+(origin.width-w)/2;
  const y=origin.top+(origin.height-h)/2;
  const options={duration:620,easing:"cubic-bezier(.33,.05,.19,1)"};
  skyline.animate([
    {transform:`translate(${x}px,${y}px) scale(${scale})`},
    {transform:"translate(0,0) scale(1)"}
  ],options);
  return el.animate([
    {clipPath:`inset(${origin.top}px ${w-origin.right}px ${h-origin.bottom}px ${origin.left}px)`},
    {clipPath:"inset(0px 0px 0px 0px)"}
  ],options);
}

export default function NightWalk({lang,origin,onClose,onDiscover}:Props) {
  const fr=lang==="fr";
  const {muted,setMuted}=useSettings();
  const dialog=useRef<HTMLDialogElement>(null);
  const surface=useRef<HTMLCanvasElement>(null);
  const game=useRef<Walk>();
  const sound=useRef<ReturnType<typeof foley>>();
  const [mode,setMode]=useState<Mode>("loading");
  const [visited,setVisited]=useState<Place[]>([]);
  const [near,setNear]=useState<Stop|null>(null);
  const [guide,setGuide]=useState<Stop|null>(null);
  const [moved,setMoved]=useState(false);
  const [offline,setOffline]=useState(false);
  const place=stops.find(s=>s.id===mode);
  const playing=mode==="street";
  useEffect(()=>{
    if(muted)return;
    const start=()=>{
      if(document.hidden) {
        sound.current?.dispose();sound.current=undefined;
      }else if(!sound.current){
        sound.current=foley();
        sound.current?.inside(!!dialog.current?.querySelector(".mh-encounter"));
      }
    };
    start();
    document.addEventListener("visibilitychange",start);
    return ()=>{
      sound.current?.dispose();
      sound.current=undefined;
      document.removeEventListener("visibilitychange",start);
    };
  },[muted]);
  useEffect(()=>sound.current?.inside(!!place),[place]);
  const enter=(id:Place)=>{
    setVisited(v=>v.includes(id)?v:[...v,id]);
    setMode(id);
  };

  useEffect(()=>{
    const el=dialog.current!;
    el.showModal();
    const still=matchMedia("(prefers-reduced-motion: reduce)").matches;
    const zoom=origin && !still ? throughWindow(el,origin) : null;
    const canvas=surface.current!;
    let active=true;
    function fallback(){
      if(!active)return;
      game.current?.dispose();
      game.current=undefined;
      setOffline(true);setMode("offline");
    }
    // Wait for the dialog to paint before doing work on its WebGL context.
    const frame=requestAnimationFrame(()=>{
      const ready=zoom?.finished.catch(()=>{});
      if (!window.WebGL2RenderingContext) {void Promise.resolve(ready).then(fallback);return}
      Promise.all([import("./walk"),ready]).then(([{walk}])=>{
        if(!active)return;
        game.current=walk(canvas,{enter,prompt:setNear,guide:setGuide,moved:()=>setMoved(true),step:()=>sound.current?.step(),lost:fallback},
          still);
        setMode("street");
      }).catch(error=>{console.error("Midtown",error);fallback()});
    });
    return ()=>{
      active=false;
      zoom?.cancel();
      cancelAnimationFrame(frame);
      game.current?.dispose();
      game.current=undefined;
      el.close();
    };
  },[origin]);

  useEffect(()=>{
    game.current?.pause(!playing);
    if(playing)surface.current?.focus({preventScroll:true});
  },[playing]);

  const leave=()=>setMode(offline?"offline":"street");
  const choose=(s:Stop)=>{
    if(offline){enter(s.id);return}
    setMode("street");
    game.current?.travel(s);
  };

  return <dialog ref={dialog} className={origin?"mw mw-from-window":"mw"} aria-label="Manhattan 1988" lang={lang}
    onClickCapture={e=>{
      const button=(e.target as Element).closest("button");
      if(button)sound.current?.press(button.dataset.foley??"click");
    }}
    onCancel={e=>{e.preventDefault();if(place || mode==="map")leave();else onClose()}}
    onKeyDown={e=>{
      if(e.key==="Escape"){
        e.preventDefault();e.stopPropagation();
        if(e.repeat)return;
        if(place || mode==="map")leave();else onClose();
      }
      if(e.code==="KeyM" && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat && (playing || mode==="map")){
        setMode(playing?"map":"street");
      }
    }}>
    <canvas ref={surface} className="mw-world" tabIndex={-1} hidden={offline}
      aria-label={fr?"Explorer Manhattan avec les flèches. M pour le plan.":"Explore Manhattan with arrow keys. M for map."}/>
    {mode==="loading" && <div className="mw-load" role="status">
      {origin && <div className="mw-skyline" aria-hidden="true" />}
      <small>NEW YORK CITY &nbsp; · &nbsp; 1988</small><b>Manhattan</b><i/>
    </div>}
    {(playing||mode==="loading") && <>
      <div className="mw-top">
        <button className="mw-round" onClick={onClose} title={fr?"Retour au bureau":"Return to desk"} aria-label={fr?"Retour au bureau":"Return to desk"}>
          <svg viewBox="0 0 24 24"><path d="M5 5L19 19M19 5L5 19"/></svg>
        </button>
        <div className="mw-postmark"><strong>MANHATTAN</strong><span>23:58 &nbsp; • &nbsp; 1988</span></div>
        <button className="mw-round mw-sound" onClick={()=>setMuted(!muted)} aria-pressed={muted} aria-label={muted?(fr?"Activer le son":"Unmute"):(fr?"Couper le son":"Mute")}>
          <svg viewBox="0 0 24 24"><path d="M3 9H7L12 5V19L7 15H3Z"/><path d={muted?"M16 10L21 15M16 15L21 10":"M16 8Q19 12 16 16M19 5Q25 12 19 19"}/></svg>
        </button>
        <button className="mw-open-map" onClick={()=>setMode("map")} disabled={!playing} title="M">
          <svg viewBox="0 0 24 24"><path d="M2 5L9 3L15 6L22 4V19L15 21L9 18L2 20ZM9 3V18M15 6V21"/></svg>{fr?"Plan":"Map"}
        </button>
      </div>
      {playing&&<>
        <Thumbstick move={(x,y)=>game.current?.setStick(x,y)}/>
        <div className="mw-foot">
          {guide?<span className="mw-travel" role="status">→ &nbsp; {guide.name}</span>:
            near?<button className="mw-interact" onClick={()=>enter(near.id)}>
              <kbd>E</kbd> <strong>{near.name}</strong> · {near[lang]}
            </button>:
            !moved?<div className="mw-hint">
              <span className="mw-mouse">{fr?"Glisser pour regarder · Clic ou flèches pour marcher":"Drag to look · Click or use arrows to walk"}</span>
              <span className="mw-touch">{fr?"Glisse pour regarder · Touche un lieu":"Drag to look · Tap a place"}</span>
              <small>{fr?"Sélectionne une vitrine ou ouvre le plan":"Select a storefront or open the map"}</small>
            </div>:null}
        </div>
      </>}
    </>}
    {(mode==="map"||mode==="offline")&&
      <Directory lang={lang} player={game.current?.player??initial} visited={visited} offline={offline}
        choose={choose} back={offline?onClose:leave}/>}
    {place&&<Encounter key={place.id} place={place.id} lang={lang} visited={visited} onLeave={leave} onExit={onClose} onDiscover={onDiscover}/>}
  </dialog>
}
