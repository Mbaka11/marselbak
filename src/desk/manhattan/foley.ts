import { audio } from "../../sfx";

// Non-musical street ambience and mechanical sounds. Reuse the desk's audio
// context and keep one private gain node for immediate teardown and mute.
export function foley() {
  const device = audio();
  if(!device)return;
  const {ctx,master,noise}=device;
  const bus=ctx.createGain();
  bus.connect(master);
  const rain=ctx.createBufferSource();
  const bed=ctx.createBuffer(2,ctx.sampleRate*4,ctx.sampleRate);
  for(let ch=0;ch<2;ch++){
    const data=bed.getChannelData(ch);
    let low=0;
    for(let i=0;i<data.length;i++){
      const n=Math.random()*2-1;
      low+=.024*(n-low);
      data[i]=n*.22+low*1.95;
    }
    // Raindrops landing on a hollow metal awning.
    for(let j=0;j<290;j++){
      const start=Math.floor(Math.random()*(data.length-1400));
      const level=.08+Math.random()*.52;
      for(let i=0;i<1300;i++)data[start+i]+=(Math.random()-.5)*level*Math.exp(-i/162);
    }
  }
  rain.buffer=bed;rain.loop=true;
  const weather=ctx.createBiquadFilter();
  weather.type="lowpass";weather.frequency.value=4400;
  const mix=ctx.createGain();
  mix.gain.value=0;
  rain.connect(weather).connect(mix).connect(bus);
  rain.start();
  function rustle(freq:number,duration:number,gain:number,delay=0) {
    if(ctx.state!=="running")return;
    const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),volume=ctx.createGain();
    src.buffer=noise;
    const t=ctx.currentTime+delay;
    filter.type="bandpass";filter.frequency.value=freq;filter.Q.value=.65;
    volume.gain.setValueAtTime(0,t);
    volume.gain.linearRampToValueAtTime(gain,t+.006);
    volume.gain.exponentialRampToValueAtTime(.0001,t+duration);
    src.connect(filter).connect(volume).connect(bus);
    src.start(t,Math.random()*.45,duration);
  }
  let lastStep=0;
  return {
    inside(value:boolean){
      weather.frequency.setTargetAtTime(value?420:4400,ctx.currentTime,.15);
      mix.gain.setTargetAtTime(value?.23:.82,ctx.currentTime,.13);
    },
    step(){
      if(ctx.currentTime-lastStep<.23)return;
      lastStep=ctx.currentTime;
      rustle(175+Math.random()*65,.24,1.35);
      rustle(1200,.12,.18,.045);
    },
    press(kind:string){
      if(kind==="tape"){
        rustle(360,.27,1.8);rustle(840,.15,.76,.12);rustle(195,.19,1.1,.24);
      }else if(kind==="stamp"){
        rustle(210,.22,2.1);rustle(1300,.09,.47);
      }else if(kind==="print"){
        for(let i=0;i<11;i++)rustle(950,.08,.26,.05*i);
      }else if(kind==="lift"){
        rustle(132,.51,1.5);rustle(710,.45,.37,.1);rustle(230,.11,.6,.53);
      }else rustle(1300,.07,.4);
    },
    dispose(){
      rain.stop();
      bus.disconnect();
    }
  };
}
