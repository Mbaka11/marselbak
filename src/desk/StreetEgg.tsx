import { lazy, Suspense, useRef } from "react";
import Blinds from "./Blinds";
import "./streetEgg.css";

const NightWalk = lazy(() => import("./manhattan/NightWalk"));

type Props = { lang: "en" | "fr" };

export default function StreetEgg({ lang, onOpen }: Props & { onOpen: (pane: HTMLButtonElement) => void }) {
  const spill = useRef<HTMLDivElement>(null);
  return (
    <>
      <div className="egg-spill" ref={spill} aria-hidden="true" />
      <Blinds lang={lang} onEnter={onOpen} onProgress={amount => {
        spill.current?.style.setProperty("--reveal", String(amount));
      }} />
    </>
  );
}

export function StreetWindow({ lang, origin, onClose, onDiscover }: Props & {
  origin: DOMRect | null;
  onClose: () => void;
  onDiscover: () => void;
}) {
  return (
    <Suspense fallback={<button className="egg-wait" onClick={onClose}>{lang === "fr" ? "Fermer" : "Close"} ×</button>}>
      <NightWalk lang={lang} origin={origin} onClose={onClose} onDiscover={onDiscover} />
    </Suspense>
  );
}
