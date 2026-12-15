import { useEffect, useRef } from "react";

// Translate a static gradient once per frame, without repainting the viewport.
// Mouse only (not touch), off under prefers-reduced-motion.
export default function Flashlight() {
  const el = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = el.current;
    if (!node || typeof window.matchMedia !== "function") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let tx = window.innerWidth / 2;
    let ty = window.innerHeight / 2;
    let raf = 0;
    let shown = false;

    const tick = () => {
      node.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
      raf = 0;
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      tx = e.clientX;
      ty = e.clientY;
      if (!shown) {
        shown = true;
        node.classList.add("fl-on");
      }
      kick();
    };
    const hide = () => {
      shown = false;
      node.classList.remove("fl-on");
    };
    const onOut = (e: MouseEvent) => {
      if (!e.relatedTarget) hide();
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("mouseout", onOut);
    window.addEventListener("blur", hide);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("mouseout", onOut);
      window.removeEventListener("blur", hide);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return <div className="fl-light" ref={el} aria-hidden="true" />;
}
