import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import './blinds.css';

type Props = { lang: 'fr' | 'en'; onEnter: (pane: HTMLButtonElement) => void; onProgress: (amount: number) => void };

export default function Blinds({ lang, onEnter, onProgress }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const pane = useRef<HTMLButtonElement>(null);
  const progress = useRef(0);
  const callback = useRef(onProgress);
  callback.current = onProgress;
  const frame = useRef(0);
  const drag = useRef<{ id: number; y: number; start: number; moved: boolean } | null>(null);
  const [open, setOpen] = useState(false);
  const [pulling, setPulling] = useState(false);
  const write = (value: number, pull = 0) => {
    progress.current = Math.max(0, Math.min(1, value));
    root.current?.style.setProperty('--open', String(progress.current));
    root.current?.style.setProperty('--pull', `${pull}px`);
    callback.current(progress.current);
  };
  const settle = (target: number) => {
    cancelAnimationFrame(frame.current);
    setOpen(target === 1);
    const start = progress.current;
    const began = performance.now();
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { write(target); return; }
    const tick = (now: number) => {
      const t = Math.min(1, (now - began) / 420);
      write(start + (target - start) * (1 - Math.pow(1 - t, 3)));
      if (t < 1) frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  };
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  const finish = (event: PointerEvent<HTMLButtonElement>, cancelled = false) => {
    const current = drag.current;
    if (!current || current.id !== event.pointerId) return;
    drag.current = null;
    setPulling(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    const wasOpen = current.start >= .5;
    const next = current.moved ? progress.current >= .5 : !wasOpen;
    settle((cancelled ? wasOpen : next) ? 1 : 0);
  };
  const fr = lang === 'fr';
  return <div ref={root} className={`vb-root${open ? ' is-open' : ''}${pulling ? ' is-pulling' : ''}`}>
    <button ref={pane} type="button" className="vb-pane egg-window"
      aria-label={open ? (fr ? 'Entrer dans Manhattan' : 'Enter Manhattan') : (fr ? 'Ouvrir le store' : 'Open the blinds')}
      aria-haspopup={open ? 'dialog' : undefined}
      title={open ? (fr ? 'Entrer dans Manhattan · 1988' : 'Enter Manhattan · 1988') : (fr ? 'Ouvrir le store' : 'Open the blinds')}
      onClick={() => {
        if (drag.current) return;
        if (!open) { settle(1); return; }
        if (pane.current) onEnter(pane.current);
      }}>
      <span className="vb-glass" aria-hidden="true" />
      <span className="vb-slats" aria-hidden="true">{Array.from({ length: 10 }, (_, i) => <i key={i} style={{ '--i': i } as CSSProperties} />)}</span>
      <span className="vb-glint" aria-hidden="true" />
    </button>
    <button type="button" className="vb-cord"
      aria-label={open ? (fr ? 'Fermer le store' : 'Close the blinds') : (fr ? 'Tirer pour ouvrir le store' : 'Pull to open the blinds')}
      aria-expanded={open}
      onPointerDown={event => {
        if (!event.isPrimary || event.button !== 0) return;
        cancelAnimationFrame(frame.current);
        drag.current = { id: event.pointerId, y: event.clientY, start: progress.current, moved: false };
        event.currentTarget.setPointerCapture(event.pointerId);
        setPulling(true);
      }}
      onPointerMove={event => {
        const current = drag.current;
        if (!current || current.id !== event.pointerId) return;
        const distance = event.clientY - current.y;
        if (Math.abs(distance) > 4) current.moved = true;
        if (current.moved) {
          const delta = current.start >= .5 ? -Math.abs(distance) : Math.max(0, distance);
          write(current.start + delta / 104, Math.max(-38, Math.min(104, distance)));
        }
      }}
      onPointerUp={event => finish(event)}
      onPointerCancel={event => finish(event, true)}
      onLostPointerCapture={event => { if (drag.current) finish(event, true); }}
      // Pointer gestures settle on release. Keyboard and assistive clicks have no click count.
      onClick={event => { if (event.detail === 0) settle(open ? 0 : 1); }}>
      <span className="vb-string" aria-hidden="true" /><span className="vb-pull" aria-hidden="true" />
    </button>
  </div>;
}
