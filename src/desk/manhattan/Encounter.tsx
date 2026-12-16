import { useRef, useState } from "react";
import "./encounter.css";

type Place = "dorsia" | "atm" | "video" | "office";
type Props = {
  place: Place;
  lang: "en" | "fr";
  visited: readonly string[];
  onLeave: () => void;
  onExit: () => void;
  onDiscover?: () => void;
};

const tapes = [
  ["film", "After Hours", "Après les heures"],
  ["led", "Electric Avenue", "Avenue électrique"],
  ["clinic", "The Waiting Room", "La salle d’attente"],
  ["pixanova-training-3d", "Depth of Field", "Profondeur de champ"],
  ["pixanova-training-capsules", "In Small Doses", "À petites doses"],
] as const;
const names = { dorsia: "Dorsia", atm: "Meridian Trust", video: "Night Shift Video", office: "Park Avenue" };

export default function Encounter({ place, lang, visited, onLeave, onExit, onDiscover }: Props) {
  const l = (en: string, fr: string) => lang === "en" ? en : fr;
  const [reservation, setReservation] = useState(false);
  const [account, setAccount] = useState<"menu" | "balance" | "statement">("menu");
  const [tape, setTape] = useState<number | null>(null);
  const [floor, setFloor] = useState(false);
  const screen = useRef<HTMLVideoElement>(null);
  const complete = ["dorsia", "atm", "video"].every((stop) => visited.includes(stop));
  const clip = tape === null ? null : tapes[tape];

  return (
    <section className={`mh-encounter mh-encounter--${place}`} aria-label={names[place]}>
      <div className="mh-object">
        <button className="mh-back" type="button" autoFocus onClick={onLeave}>← {l("Back to the street", "Retour dans la rue")}</button>
        {place === "dorsia" && (
          <div className="mh-book">
            <div className="mh-page mh-dining">
              <small>MANHATTAN · 1988</small>
              <h2>Dorsia</h2>
              <span className="mh-ornament" aria-hidden="true">❦</span>
              <p>{l("Through the velvet curtain, you can see every table. They’re all empty.", "Derrière le rideau de velours, toutes les tables sont visibles. Elles sont toutes vides.")}</p>
            </div>
            <form className="mh-page mh-ledger" onSubmit={(event) => { event.preventDefault(); setReservation(true); }} onChange={() => setReservation(false)}>
              <h3>{l("Reservations", "Réservations")}</h3>
              <label>{l("Guests", "Convives")} <select defaultValue="2"><option>1</option><option>2</option><option>3</option><option>4</option><option>6</option></select></label>
              <label>{l("Time", "Heure")} <select defaultValue="20:30"><option>19:30</option><option>20:00</option><option>20:30</option><option>21:00</option><option>23:00</option></select></label>
              <button type="submit" data-foley="stamp">{l("Ask for a table", "Demander une table")}</button>
              <div className="mh-book-status" role="status">{reservation && <span>{l("Fully booked", "Complet")}</span>}</div>
            </form>
          </div>
        )}

        {place === "atm" && (
          <div className="mh-atm">
            <h2>Meridian Trust <span>◇</span></h2>
            <div className="mh-atm-screen" aria-live="polite">
              <p className="mh-atm-clock">{l("NIGHT SERVICE", "SERVICE DE NUIT")}<time>23:58</time></p>
              {account === "menu" && <p>{l("SELECT A TRANSACTION", "CHOISISSEZ UNE OPÉRATION")}</p>}
              {account === "balance" && <p>{l("AVAILABLE • $0.00", "DISPONIBLE • 0,00 $")}<br />{l("CASH DISPENSER EMPTY", "DISTRIBUTEUR VIDE")}</p>}
              {account === "statement" && (
                <p>{l("STATEMENT PRINTED", "RELEVÉ IMPRIMÉ")}<br />{l("NEXT ENTRY · PENDING", "PROCHAINE ENTRÉE · EN ATTENTE")}</p>
              )}
            </div>
            <div className="mh-atm-buttons">
              <button onClick={() => setAccount("balance")}>{l("Balance", "Solde")}</button>
              <button data-foley="print" onClick={() => setAccount("statement")}>{l("Statement", "Relevé")}</button>
              <button onClick={() => setAccount("menu")}>{l("Clear", "Effacer")}</button>
            </div>
            <div className="mh-printer">
              <div className="mh-slot" aria-hidden="true" />
              {account === "statement" && (
                <div className="mh-receipt" role="status">
                  <div className="mh-receipt-head"><strong>MERIDIAN TRUST</strong><span>23:58</span></div>
                  <ul>
                    <li>DORSIA · {visited.includes("dorsia") ? l("TABLE DENIED", "TABLE REFUSÉE") : "—"}</li>
                    <li>NIGHT SHIFT · {visited.includes("video") ? l("RENTAL LOGGED", "LOCATION INSCRITE") : "—"}</li>
                    <li>PARK AVENUE · {visited.includes("office") ? l("ENTRY LOGGED", "ENTRÉE INSCRITE") : "—"}</li>
                  </ul>
                  <p>23:59 · 18F · {l("PENDING", "EN ATTENTE")}</p>
                </div>
              )}
            </div>
          </div>
        )}

        {place === "video" && (
          <div className="mh-rental">
            <div className="mh-tv">
              <div className="mh-tv-screen">
                {clip ? (
                  <div key={clip[0]} className="mh-tv-signal">
                    <video ref={screen} src={`/night/montage/${clip[0]}.mp4`} poster={`/night/montage/${clip[0]}.jpg`} muted autoPlay playsInline aria-label={l(clip[1], clip[2])} />
                    <span className="mh-tv-tracking" aria-hidden="true" />
                  </div>
                ) : <span className="mh-tv-channel">AV 1</span>}
              </div>
              <div className="mh-vcr">
                <i aria-hidden="true" />
                <button disabled={!clip} onClick={() => {
                  const video = screen.current;
                  if (video) {
                    video.currentTime = 0;
                    void video.play().catch(() => {});
                  }
                }}>{l("Replay", "Rejouer")}</button>
                <button disabled={!clip} onClick={() => setTape(null)}>{l("Eject", "Éjecter")}</button>
              </div>
            </div>
            <div className="mh-shelf">
              <h2>Night Shift <span>VIDEO</span></h2>
              {tapes.map(([id, en, fr], index) => (
                <button key={id} data-foley="tape" aria-pressed={index === tape} onClick={() => {
                  if (tape === index) {
                    void screen.current?.play().catch(() => {});
                  } else {
                    setTape(index);
                  }
                }}>
                  <span className="mh-cassette-reel" aria-hidden="true" />
                  <span className="mh-cassette-label">{l(en, fr)}</span>
                  <small aria-hidden="true">VHS</small>
                </button>
              ))}
            </div>
          </div>
        )}

        {place === "office" && (
          <div className="mh-elevator">
            <div className={`mh-elevator-doors${floor ? " mh-elevator-doors--open" : ""}`}>
              <div className="mh-elevator-void" role="status">
                {floor && (complete ? (
                  <div className="mh-reservation">
                    <small>{l("Reservation confirmed", "Réservation confirmée")}</small>
                    <strong>Dorsia</strong>
                    <span className="mh-reservation-name">M. Bakashov</span>
                    <span>{l("Tonight", "Ce soir")} · 20:30</span>
                  </div>
                ) : l(
                  "On the dark floor, a street map is pinned to the wall. Three names are circled in red ink: Dorsia, Meridian Trust, Night Shift Video.",
                  "Dans le noir, un plan de quartier est épinglé au mur. Trois noms sont entourés à l’encre rouge : Dorsia, Meridian Trust, Night Shift Video.",
                ))}
              </div>
            </div>
            <div className="mh-lift-panel">
              <h2>Park Avenue</h2>
              <output aria-live="polite">{floor ? "18" : "G"}</output>
              <button type="button" data-foley="lift" aria-pressed={floor} onClick={() => {
                if (floor) return;
                setFloor(true);
                if (complete) onDiscover?.();
              }}>18</button>
              <button type="button" onClick={onExit}>{l("Lobby", "Hall")}</button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
