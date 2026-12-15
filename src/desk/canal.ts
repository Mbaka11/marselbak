/** The night shift. Project an endless glass gallery in metres along +Z. */
export function canal(canvas: HTMLCanvasElement, still: boolean) {
  const ctx = canvas.getContext("2d")!;
  function surface(width: number, height: number) {
    const layer = document.createElement("canvas");
    layer.width = width;
    layer.height = height;
    return layer.getContext("2d")!;
  }
  const c = surface(1, 1);
  const city = surface(2400, 1000);
  let seed = 172;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const sky = city.createLinearGradient(0, 0, 0, 1000);
  sky.addColorStop(0, "#080d1b");
  sky.addColorStop(.65, "#738699");
  sky.addColorStop(1, "#e1b39e");
  city.fillStyle = sky;
  city.fillRect(0, 0, 2400, 1000);
  for (const depth of [0, 1, 2]) {
    for (let left = 0; left < 2400;) {
      const width = 60 + Math.floor(rand() * 110);
      const top = Math.floor(245 + depth * 112 + rand() * 375);
      city.fillStyle = ["#48556a", "#253243", "#0d1622"][depth];
      city.fillRect(left, top, width, 1000);
      city.fillRect(left + width * .2, top - 27, width * .6, 28);
      city.fillRect(left + width * .4, top - 90, 3, 76);
      city.fillStyle = "#ff5347";
      city.fillRect(left + width * .4, top - 92, 4, 4);
      for (let row = top + 8; row < 1000; row += 15) {
        const warm = rand() > .6;
        for (let col = left + 5; col < left + width - 7; col += 11) {
          city.fillStyle = rand() > .69 ? (warm ? "#ffdfa5" : "#cce4ed") : "#050d1b55";
          city.fillRect(col, row, 7, 8);
        }
      }
      left += width + Math.floor(rand() * 24);
    }
  }
  const cards = ["MARSEL BAKASHOV", "POSITION VACANT", "MARSEL BAKASHOV", "POSITION VACANT"].map((name, i) => {
    const p = surface(560, 320);
    p.fillStyle = "#f1eadd";
    p.fillRect(0, 0, 560, 320);
    p.fillStyle = "#221d19";
    p.font = "18px Georgia";
    p.fillText("212  555  0189", 26, 38);
    p.textAlign = "right";
    p.fillText("FLOOR  4" + (i + 1), 534, 38);
    p.textAlign = "center";
    p.font = "34px Georgia";
    p.fillText(name, 280, 155);
    p.font = "19px Georgia";
    p.fillText("V I C E   P R E S I D E N T", 280, 188);
    p.fillText("PARK AVENUE    •    NEW YORK, NY", 280, 291);
    if (i === 3) {
      p.fillStyle = "#86172a";
      p.fillRect(92, 142, 376, 5);
    }
    return p.canvas;
  });
  let w = 0, h = 0, f = 0, frame = 0, last = 0, time = 0;
  let x = 0, y = 0, tx = 0, ty = 0, speed = 0, distance = 0, down = false;
  function resize() {
    const ratio = Math.min(devicePixelRatio, 2, 1600 / Math.max(canvas.clientWidth, canvas.clientHeight));
    w = canvas.width = c.canvas.width = Math.max(1, Math.floor(canvas.clientWidth * ratio));
    h = canvas.height = c.canvas.height = Math.max(1, Math.floor(canvas.clientHeight * ratio));
    f = Math.min(h, Math.max(w * .77, h * .62));
    draw();
  }

  function draw() {
    if (h < 2) return;
    const horizon = Math.round(h * (.51 + y * .065));
    const cx = w * .5 + x * w * .045;
    const shift = x * 1.25;
    const tile = h * 1.56;
    c.fillStyle = "#101724";
    c.fillRect(0, 0, w, h);
    for (let left = (cx - shift * 12) % tile - tile; left < w; left += tile)
      c.drawImage(city.canvas, left, horizon - h * .65, tile + 1, h * .65);
    c.save();
    c.translate(cx, horizon);
    function quad(color: string, a: number, b: number, l: number, r: number, top: number, bottom: number) {
      c.fillStyle = color;
      c.beginPath();
      c.moveTo((l - shift) * a, top * a);
      c.lineTo((r - shift) * a, bottom * a);
      c.lineTo((r - shift) * b, bottom * b);
      c.lineTo((l - shift) * b, top * b);
      c.closePath();
      c.fill();
    }
    const near = Math.max(w, h) * 2;
    quad("#282930", near, 0, -2.6, 2.6, -1.85, -1.85);
    for (const side of [-1, 1]) {
      const u = side * 2.6;
      quad("#09122055", near, 0, u, u, -1.85, .05);
      quad("#101016", near, 0, u, u, -1.85, -1.61);
      quad("#c5ad83", near, 0, u, u, -1.63, -1.61);
      quad("#090c11", near, 0, u, u, -.19, -.15);
      quad("#15151a", near, 0, side * .62, side * 2.58, -1.85, -1.85);
      quad("#ccb38c", near, 0, side * 2.2, side * 2.24, -1.85, -1.85);
    }
    // Draw each bay from its true depth so no near-plane edges cross the viewer.
    const start = Math.floor(distance / 4);
    for (let i = start + 24; i >= start; i--) {
      const z = i * 4 - distance;
      const k = f / (z + 4);
      if (k > near) continue;
      for (const side of [-1, 1]) {
        const u = side * 2.6 - shift;
        c.fillStyle = "#080b10";
        c.fillRect(u * k - .12 * k, -1.86 * k, .24 * k, 1.87 * k);
        c.fillStyle = "#928573";
        c.fillRect(u * k - side * .11 * k, -1.85 * k, .014 * k, 1.85 * k);
        c.fillStyle = "#080d18";
        if (z + 2 > .1) {
          const mid = f / (z + 2);
          c.fillRect(u * mid, -1.85 * mid, .035 * mid, 1.86 * mid);
        }
      }
      // Clip the entire light once its far edge has passed the camera.
      if (z + 3.2 <= .1) continue;
      const a = f / Math.max(.1, z + .8), b = f / (z + 3.2);
      quad("#070911", a, b, -.55, .55, -1.85, -1.85);
      const red = i % 7 === 2;
      if (i <= start + 6) {
        c.shadowColor = red ? "#ff1937" : "#fff6db99";
        c.shadowBlur = Math.min(45, k * .22);
      }
      quad(red ? "#ef3748" : "#fff6df", a, b, -.46, .46, -1.84, -1.84);
      c.shadowBlur = 0;
    }
    c.restore();
    ctx.drawImage(c.canvas, 0, 0);
    ctx.save();
    ctx.translate(0, horizon);
    ctx.scale(1, -1);
    ctx.drawImage(c.canvas, 0, 0, w, horizon, 0, -Math.max(horizon, h - horizon), w, Math.max(horizon, h - horizon));
    ctx.restore();
    const floor = ctx.createLinearGradient(0, horizon, 0, h);
    floor.addColorStop(0, "#060a11d9");
    floor.addColorStop(1, "#10101977");
    ctx.fillStyle = floor;
    ctx.fillRect(0, horizon, w, h);
    ctx.strokeStyle = "#bfb9aa44";
    ctx.beginPath();
    for (let j = -3; j <= 3; j++) {
      ctx.moveTo(cx, horizon);
      ctx.lineTo(cx + (j * .85 - shift) * (h - horizon) / 1.85, h);
    }
    for (let j = 1; j < 22; j++) {
      const row = horizon + 1.85 * f / (j * 2 - distance % 2);
      ctx.moveTo(cx - (2.6 + shift) * (row - horizon) / 1.85, row);
      ctx.lineTo(cx + (2.6 - shift) * (row - horizon) / 1.85, row);
    }
    ctx.stroke();
    // A succession of appointment cards drifts past at eye level.
    const first = Math.floor(distance / 5);
    for (let i = first + 7; i >= first; i--) {
      const z = i * 5 + 4 - distance;
      if (z < .15) continue;
      const k = f / z;
      const angle = time * .7 + i * 2.3;
      ctx.save();
      ctx.translate(cx + k * ((i % 2 ? -.65 : .65) + .31 * Math.sin(angle) - shift),
        horizon + k * (.36 * Math.cos(angle) + .08));
      ctx.rotate(.32 * Math.sin(angle + 1));
      ctx.transform(1, .13 * Math.cos(angle), 0, .8 + .2 * Math.cos(angle), 0, 0);
      ctx.globalAlpha = Math.min(1, z - .15, 4 / z + .25);
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(cards[i % cards.length], -.46 * k, -.263 * k, .92 * k, .526 * k);
      ctx.restore();
    }
  }

  function tick(now:number) {
    frame=requestAnimationFrame(tick);
    if(now-last<1000/60 - 1) return;
    const dt=Math.min(.08,(now-last)/1000);
    last=now;
    time+=dt;
    speed+=((down?8:1.05)-speed)*dt*3;
    distance+=speed*dt;
    const follow = 1 - Math.exp(-12 * dt);
    x += (tx - x) * follow;
    y += (ty - y) * follow;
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
