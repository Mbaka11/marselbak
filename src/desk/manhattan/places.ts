export const stops = [
  { id: "dorsia", x: -8.5, z: 0, name: "Dorsia", fr: "Réserver une table", en: "Book a table", color: "#ffac84" },
  { id: "atm", x: 8.5, z: 10, name: "ATM", fr: "Consulter le solde", en: "Check balance", color: "#83ebbd" },
  { id: "video", x: 8.5, z: -3, name: "Video", fr: "Louer une cassette", en: "Rent a tape", color: "#ff9fce" },
  { id: "office", x: -8.5, z: -13, name: "Park Avenue", fr: "Prendre l’ascenseur", en: "Call elevator", color: "#d5dfff" },
] as const;

export type Stop = typeof stops[number];
export type Place = Stop["id"];
export type MapPoint = { x: number; z: number; yaw: number };
export const initial = { x: -.5, z: 13, yaw: .09 };
export const clamp = (x: number, min: number, max: number) => Math.max(min, Math.min(max, x));
