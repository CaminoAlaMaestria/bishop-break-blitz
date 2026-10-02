/** Códigos de bonificación por nivel superado, canjeables en otros juegos (p. ej. Chess Cards Creator, apartado Alfil). */
export const BONUS_VERSION = 1;
const ALPHABET = "0123456789ABCDEFGHJKLMNPQRSTUVWXYZ";

function checksum(input: string) {
  let h = 5381;
  for (let i = 0; i < input.length; i++) h = ((h * 33) ^ input.charCodeAt(i)) >>> 0;
  let out = "";
  for (let i = 0; i < 4; i++) { out += ALPHABET[h % ALPHABET.length]; h = Math.floor(h / ALPHABET.length); }
  return out;
}

export type LevelBonus = { level: number; score: number; title: string; effect: string; code: string; qr: string; date: number };

const TIERS = ["Bronce", "Plata", "Oro", "Platino", "Diamante", "Maestro"];

export function bonusFor(level: number) {
  const tier = TIERS[Math.min(TIERS.length - 1, Math.floor((level - 1) / 2))]!;
  const pct = 5 * level;
  const secs = 5 * level;
  return { title: `Alfil ${tier} · Nivel ${level}`, effect: `+${pct}% puntos en jugadas de alfil y +${secs} s de reloj.` };
}

export function makeBonus(level: number, score: number): LevelBonus {
  const base = `AL${BONUS_VERSION}N${String(level).padStart(2, "0")}P${String(score).padStart(6, "0")}`;
  const code = (base + checksum(base)).match(/.{1,5}/g)!.join("-");
  const data = JSON.stringify({ g: "alfil", v: BONUS_VERSION, n: level, p: score, c: checksum(base) });
  return { level, score, ...bonusFor(level), code, qr: `https://chess-card-creator.lovable.app/canjear?alfil=${encodeURIComponent(code)}&d=${encodeURIComponent(data)}`, date: Date.now() };
}

const KEY = "alfil-bonus";
export function loadBonuses(): LevelBonus[] {
  try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; }
}
export function saveBonus(b: LevelBonus) {
  const list = loadBonuses().filter((x) => x.level !== b.level || x.score >= b.score ? x.level !== b.level || true : false);
  const prev = list.find((x) => x.level === b.level);
  const next = prev && prev.score >= b.score ? list : [...list.filter((x) => x.level !== b.level), b];
  next.sort((a, c) => a.level - c.level);
  localStorage.setItem(KEY, JSON.stringify(next));
  return next;
}
