/** A continuous canal. World units are metres, +z points down the waterway. */
export function canal(canvas: HTMLCanvasElement, still: boolean) {
  const ctx = canvas.getContext("2d")!;
  const scene = document.createElement("canvas");
  const c = scene.getContext("2d")!;
  const sky = document.createElement("canvas");
  const s = sky.getContext("2d")!;
  let w = 0, h = 0, focal = 0, frame = 0, last = 0, time = 0;
  let x = 0, y = 0, tx = 0, ty = 0, speed = 0, distance = 0, down = false;
  let seed = 123;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const blocks = Array.from({ length: 120 }, () => ({
    height: 5 + rand() ** 2 * 28, inset: rand() * 6,
    lights: Array.from({ length: 90 }, rand),
  }));

  function resize() {
    const ratio = Math.min(devicePixelRatio, 2, 1600 / Math.max(canvas.clientWidth, canvas.clientHeight));
    w = canvas.width = scene.width = sky.width = Math.max(1, Math.floor(canvas.clientWidth * ratio));
    h = canvas.height = scene.height = sky.height = Math.max(1, Math.floor(canvas.clientHeight * ratio));
    focal = Math.min(w * .92, h * .88);
    seed = 817;
    const gradient = s.createLinearGradient(0, 0, 0, h * .59);
    ["#060e25","#14335a","#548797","#f29875"].forEach((color, i) => gradient.addColorStop(i / 3, color));
    s.fillStyle = gradient;
    s.fillRect(0, 0, w, h);
    for (let i = 0; i < w; i++) {
      s.fillStyle = "rgba(215,248,255," + rand() * .8 + ")";
      s.fillRect(rand() * w, rand() * h * .48, rand() * 1.7, 1.4);
    }
    const mx = w * .5, my = h * .325, radius = Math.min(w * .145, h * .103);
    const glow = s.createRadialGradient(mx,my,radius,mx,my,radius*3.4);
    glow.addColorStop(0,"#ffb27399");
    glow.addColorStop(1,"#ff866000");
    s.fillStyle = glow;
    s.fillRect(0,0,w,h);
    const moon = s.createLinearGradient(0,my-radius,0,my+radius);
    moon.addColorStop(0,"#fffae2");
    moon.addColorStop(1,"#ffab71");
    s.fillStyle = moon;
    s.beginPath();
    s.arc(mx,my,radius,0,Math.PI*2);
    s.fill();
    for(let i=0;i<140;i++) {
      s.fillStyle = "#7e485410";
      s.beginPath();
      const angle = rand()*6.28, r = Math.sqrt(rand())*radius*.91;
      s.arc(mx+Math.cos(angle)*r,my+Math.sin(angle)*r,rand()*radius*.09,0,6.29);
      s.fill();
    }
    for(let i=0;i<90;i++) {
      s.fillStyle = "#30456526";
      s.fillRect(rand()*w, h*(.36+rand()*.18),rand()*w*.25, rand()*h*.006);
    }
    for(let i=0;i<180;i++) {
      s.fillStyle = "#35425d66";
      s.fillRect(rand()*w,h*(.48+rand()*.11),w*rand()*.028,h*.24);
    }
    draw();
  }

  function draw() {
    const horizon = h * (.555 + y*.04);
    const eye = 2.5 - y*.8;
    const cx = w * (.5 + x*.045);
    c.drawImage(sky,0,0);
    // Project the quays and buildings back to front. Each block has a
    // street-facing wall and a receding facade along the canal.
    const start = Math.floor(distance / 9);
    for(let i=start+19;i>=start;i--) {
      const near = Math.max(.2,i*9-distance), far = i*9+9-distance;
      const a = focal/near, b = focal/far;
      for(const side of [-1,1]) {
        const block = blocks[(i*2+(side+1)/2)%blocks.length];
        const u = 7 + block.inset - x*side*3.8;
        if (u*b>w*.56) continue;
        c.save();
        c.translate(cx,horizon);
        c.scale(side,1);
        const fog = Math.min(1,near/180);
        const shade = (l:number) => `rgb(${8+l+fog*102},${14+l+fog*99},${29+l+fog*104})`;
        function face(left:number, top:number, base:number, color:string) {
          c.fillStyle=color;
          c.beginPath();
          c.moveTo(left*b,(eye-top)*b);
          c.lineTo(left*a,(eye-top)*a);
          c.lineTo(left*a,(eye-base)*a);
          c.lineTo(left*b,(eye-base)*b);
          c.closePath();
          c.fill();
        }
        const edge = 6-x*side*3.8;
        c.fillStyle = shade(18);
        c.beginPath();
        c.moveTo(edge*b,(eye-.6)*b);
        c.lineTo(edge*a,(eye-.6)*a);
        c.lineTo(w,(eye-.6)*a);
        c.lineTo(w,(eye-.6)*b-1);
        c.closePath();
        c.fill();
        face(edge,.6,0,shade(1));
        const height = block.height;
        face(u,height,.6,shade(10));
        c.fillStyle = shade(0);
        c.fillRect(u*a,(eye-height)*a,w,(height-.6)*a);
        c.fillRect((u+2)*a,(eye-height-1)*a,3*a,a*1.1);
        c.fillRect((u+3)*a,(eye-height-3)*a,.05*a,3*a);
        face(u-.12,height,height-.22,shade(0));
        for(let floor=0;floor*3+3<height;floor++) {
          const top=eye-3.1-floor*3;
          for(let j=0;j<5;j++) {
            const light = block.lights[floor*5+j];
            c.fillStyle = light>.84 ? "#ffcb87" : light>.73 ? "#8cd5df" : shade(3);
            c.globalAlpha=1-fog*.85;
            const k=focal/(near+1+j*1.65);
            c.fillRect(k*u,top*k,-k*k*u*.77/focal,1.5*k);
            if(near>1) c.fillRect((u+1+j*1.8)*a,top*a,a*.94,1.5*a);
          }
        }
        c.globalAlpha=1;
        const lamp = (6.4-x*side*3.8)*b;
        c.fillStyle=shade(0);
        c.fillRect(lamp,(eye-3.5)*b,.085*b,3*b);
        c.fillStyle="#ffdf95";
        c.fillRect(lamp-.09*b,(eye-3.75)*b,.26*b,.45*b);
        const halo=c.createRadialGradient(lamp,(eye-3.5)*b,0,lamp,(eye-3.5)*b,b*2);
        halo.addColorStop(0,"#ffb253ad");
        halo.addColorStop(.38,"#ff9a392d");
        halo.addColorStop(1,"#ff801000");
        c.fillStyle=halo;
        c.fillRect(lamp-b*2,(eye-5.5)*b,b*4,b*4);
        c.restore();
      }
    }
    // Mirror the view in uneven horizontal strips, keeping the quay edges intact.
    ctx.drawImage(scene,0,0);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx,horizon);
    ctx.lineTo(cx-(6+x*3.8)*(h-horizon)/eye,h);
    ctx.lineTo(cx+(6-x*3.8)*(h-horizon)/eye,h);
    ctx.closePath();
    ctx.clip();
    for(let row=0;row<h-horizon;row+=2) {
      const wave = Math.sin(row*.52+time*2)+Math.sin(row*3.75-time*3);
      const dx = wave*row*.035;
      ctx.drawImage(scene,0,horizon-row+wave*row*.037,w,3,dx,horizon+row,w,3);
    }
    ctx.fillStyle="#00162666";
    ctx.fillRect(0,horizon,w,h);
    ctx.restore();
    seed=172;
    for(let i=0;i<150;i++) {
      const z = 1+(rand()*65+65-distance%65)%65, k=focal/z;
      const px=cx+(rand()*16-8-x*3.8)*k;
      const py=horizon+(eye-rand()*9+Math.sin(i+time)*.32)*k;
      ctx.fillStyle="rgba(255,224,155,"+(.45+.35*Math.sin(i+time*2))+")";
      ctx.beginPath();
      ctx.arc(px,py,Math.min(5,k*.04),0,6.29);
      ctx.fill();
    }
  }

  function tick(now:number) {
    frame=requestAnimationFrame(tick);
    if(now-last<1000/45) return;
    const dt=Math.min(.08,(now-last)/1000);
    last=now;
    time+=dt;
    speed+=((down?14:1.6)-speed)*dt*3;
    distance+=speed*dt;
    x+=(tx-x)*dt*4;
    y+=(ty-y)*dt*4;
    draw();
  }
  function move(e:PointerEvent) {
    const box=canvas.getBoundingClientRect();
    tx=Math.max(-1,Math.min(1,2*(e.clientX-box.left)/box.width-1));
    ty=Math.max(-1,Math.min(1,2*(e.clientY-box.top)/box.height-1));
    if(still) { x=tx; y=ty; draw(); }
  }
  canvas.onpointermove=move;
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);down=true;move(e)};
  canvas.onlostpointercapture=()=>{down=false};
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);
  if(!still) frame=requestAnimationFrame(tick);
  return ()=>{
    observer.disconnect();
    cancelAnimationFrame(frame);
    canvas.onpointermove=canvas.onpointerdown=canvas.onlostpointercapture=null;
  };
}

