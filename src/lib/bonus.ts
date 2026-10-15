/** Códigos de bonificación por nivel superado, canjeables en Chess Club Manager (ecosistema interclubs26, pieza Alfil). */
export const BONUS_VERSION = 2;
export const BONUS_APP = "interclubs26";
const ALPHABET = "0123456789ABCDEFGHJKLMNPQRSTUVWXYZ";

function checksum(input: string) {
  let h = 5381;
  for (let i = 0; i < input.length; i++) h = ((h * 33) ^ input.charCodeAt(i)) >>> 0;
  let out = "";
  for (let i = 0; i < 4; i++) { out += ALPHABET[h % ALPHABET.length]; h = Math.floor(h / ALPHABET.length); }
  return out;
}

function randomPart(n = 4) {
  let s = "";
  for (let i = 0; i < n; i++) s += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  return s;
}

export type BonusPayload = { app: string; id: string; tipo: "alfil"; fuerza: number };
export type LevelBonus = { level: number; score: number; title: string; effect: string; code: string; qr: string; payload: BonusPayload; date: number };

const TIERS = ["Bronce", "Plata", "Oro", "Platino", "Diamante", "Maestro"];

export function bonusFor(level: number) {
  const tier = TIERS[Math.min(TIERS.length - 1, Math.floor((level - 1) / 2))]!;
  return { title: `Alfil ${tier} · Nivel ${level}`, effect: `Fuerza ${level}: mejora los alfiles de tu club en Chess Club Manager.` };
}

/** id = ALFIL_{nivel}_{aleatorio}{checksum}: el checksum permite verificarlo sin servidor. */
export function makeBonus(level: number, score: number): LevelBonus {
  const rnd = randomPart();
  const base = `ALFIL_${level}_${rnd}`;
  const id = `${base}${checksum(BONUS_APP + base)}`;
  const payload: BonusPayload = { app: BONUS_APP, id, tipo: "alfil", fuerza: Math.min(5, Math.max(1, level)) };
  const json = JSON.stringify(payload);
  return { level, score, ...bonusFor(level), code: json, qr: json, payload, date: Date.now() };
}

export function verifyBonus(p: BonusPayload) {
  const m = /^ALFIL_(\d+)_([0-9A-Z]{4})([0-9A-Z]{4})$/.exec(p.id);
  return !!m && p.app === BONUS_APP && p.tipo === "alfil" && Math.min(5, Math.max(1, Number(m[1]))) === p.fuerza && checksum(BONUS_APP + `ALFIL_${m[1]}_${m[2]}`) === m[3];
}

const KEY = "alfil-bonus-v2";
export function loadBonuses(): LevelBonus[] {
  try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; }
}
export function saveBonus(b: LevelBonus) {
  const list = loadBonuses();
  const prev = list.find((x) => x.level === b.level);
  const next = prev && prev.score >= b.score ? list : [...list.filter((x) => x.level !== b.level), b];
  next.sort((a, c) => a.level - c.level);
  localStorage.setItem(KEY, JSON.stringify(next));
  return next;
}
