import { useEffect, useRef, useState } from "react";
import "./montage.css";

type Props = { lang: "en" | "fr" };

const T = {
  en: {
    title: "// edits_",
    intro: "I also edit videos for companies: promos, LED screen loops, and training videos.",
  },
  fr: {
    title: "// montage_",
    intro: "je monte aussi des vidéos pour des entreprises : promos, boucles d'écrans LED et vidéos de formation.",
  },
} as const;

// name = file in public/night/montage (mp4 + jpg poster), ar = width / height
const CLIPS = [
  { name: "film", ar: 16 / 9, label: { en: "promo film", fr: "film promo" } },
  { name: "led", ar: 516 / 1032, label: { en: "led loop", fr: "boucle led" } },
  { name: "clinic", ar: 516 / 1032, label: { en: "screen loop", fr: "boucle écran" } },
  { name: "pixanova-training-3d", ar: 9 / 16, label: { en: "PixaNova Training · 3D", fr: "Formation PixaNova · 3D (anglais)" } },
  { name: "pixanova-training-capsules", ar: 9 / 16, label: { en: "PixaNova Training · Capsules", fr: "Formation PixaNova · Capsules (anglais)" } },
] as const;

const columns = CLIPS.map(({ ar }) => `minmax(0, ${ar}fr)`).join(" ");
const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function Montage({ lang }: Props) {
  const t = T[lang];
  const root = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const vids = el.querySelectorAll("video");
    const still = reduced();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.target === el && e.isIntersecting) setInView(true);
          if (e.target instanceof HTMLVideoElement) {
            if (e.intersectionRatio < 0.35) e.target.pause();
            else if (!still) e.target.play().catch(() => {});
          }
        }
      },
      { threshold: [0, 0.35] }
    );
    io.observe(el);
    vids.forEach((v) => io.observe(v));
    return () => io.disconnect();
  }, []);

  return (
    <section className={"mt-root" + (inView ? " in" : "")} ref={root}>
      <h2 className="mt-heading">{t.title}</h2>
      <p className="mt-intro">{t.intro}</p>
      <div className="mt-grid" style={{ ["--mt-columns" as string]: columns }}>
        {CLIPS.map((c, i) => (
            <figure key={c.name} className="mt-item" style={{ ["--ar" as string]: c.ar, ["--i" as string]: i }}>
              <video
                src={`/night/montage/${c.name}.mp4`}
                poster={`/night/montage/${c.name}.jpg`}
                muted
                loop
                playsInline
                preload="none"
                aria-label={c.label[lang]}
              />
              <figcaption>{c.label[lang]}</figcaption>
            </figure>
        ))}
      </div>
    </section>
  );
}
