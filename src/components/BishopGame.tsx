// @ts-nocheck -- game loop uses dense array indexing
import { useEffect, useRef, useState } from "react";
import { loadBonuses, makeBonus, saveBonus, type LevelBonus } from "@/lib/bonus";
import { BonusCard } from "@/components/BonusCard";

function GameMark({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 128 128" role="img" aria-label="Alfil azul rompiendo un plato en diagonal">
      <defs>
        <linearGradient id="mark-bg" x1="18" y1="112" x2="110" y2="16" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F9C74F" /><stop offset="1" stopColor="#F9844A" />
        </linearGradient>
        <linearGradient id="mark-bishop" x1="31" y1="94" x2="77" y2="31" gradientUnits="userSpaceOnUse">
          <stop stopColor="#174EA6" /><stop offset="1" stopColor="#3A86FF" />
        </linearGradient>
      </defs>
      <rect x="4" y="4" width="120" height="120" rx="26" fill="url(#mark-bg)" />
      <path d="M12 94 94 12" stroke="#FFF4D6" strokeWidth="7" strokeLinecap="round" opacity=".55" />
      <g stroke="#123A78" strokeWidth="3" strokeLinejoin="round">
        <path d="M21 105h66c1-8-5-13-16-15l-3-10H40l-3 10c-10 2-16 7-16 15Z" fill="url(#mark-bishop)" />
        <path d="M42 77c3-9 9-16 15-21-6-5-9-11-8-17 1-9 9-16 18-16s17 7 18 16c1 8-4 15-12 20 6 5 10 11 12 18H42Z" fill="url(#mark-bishop)" />
        <circle cx="67" cy="20" r="8" fill="#3A86FF" />
      </g>
      <path d="m73 27-15 25" stroke="#FFF4D6" strokeWidth="5" strokeLinecap="round" />
      <path d="M39 78h47" stroke="#123A78" strokeWidth="4" strokeLinecap="round" />
      <path d="M89 28c14 5 25 15 28 27-10 8-24 12-39 8l7-14-12-11c4-5 9-8 16-10Z" fill="#F8FCFF" stroke="#277DA1" strokeWidth="3" strokeLinejoin="round" />
      <path d="M91 35c8 3 15 8 19 15-7 5-15 7-23 6l5-8-7-7c2-3 4-5 6-6Z" fill="#90E0EF" />
      <path d="m79 63 8-14" stroke="#F94144" strokeWidth="4" strokeLinecap="round" />
      <g fill="#F8FCFF" stroke="#277DA1" strokeWidth="2.5" strokeLinejoin="round">
        <path d="m103 20 11-7-2 13Z" /><path d="m116 36 8 1-6 7Z" /><path d="m95 16 3-10 6 8Z" /><path d="m111 64 11 5-11 5Z" />
      </g>
      <path d="M89 21 83 11M113 27l8-5M103 71l4 10" stroke="#F94144" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

type Dir = { x: number; y: number };
type Mover = { x: number; y: number; tx: number; ty: number; p: number; moving: boolean; dir: Dir | null };
type Plate = Mover & { gold: boolean; life: number; rolling: boolean };
type Enemy = Mover & { dead: number };
type Particle = { x: number; y: number; vx: number; vy: number; life: number; color: string; size: number; rot: number };
type Floater = { x: number; y: number; text: string; life: number; color: string };
type Phase = "start" | "playing" | "paused" | "levelup" | "over";

const N = 10;
const C = {
  light: "#fbf1dc", dark: "#d9c2a0", darkLine: "#cdb18a", wall: "#8a5a3b", wallTop: "#a8744f",
  column: "#9aa3ad", hole: "#2b1d16", plate: "#ffffff", rim: "#3f7fbf", gold: "#f2b321",
  player: "#2667c9", enemy: "#c7372f", text: "#3b2a20",
};
const DIRS: [Dir, Dir, Dir, Dir] = [{ x: -1, y: -1 }, { x: 1, y: -1 }, { x: -1, y: 1 }, { x: 1, y: 1 }];

const isLight = (x: number, y: number) => (x + y) % 2 === 0;

// ---------- audio ----------
let actx: AudioContext | null = null;
function ac() {
  if (!actx) actx = new (window.AudioContext || (window as any).webkitAudioContext)();
  return actx;
}
function tone(freq: number, dur: number, type: OscillatorType, vol = 0.15, slide = 0, delay = 0) {
  const a = ac(); const t = a.currentTime + delay;
  const o = a.createOscillator(); const g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur);
}
function smash(combo: number) {
  const a = ac(); const t = a.currentTime;
  const len = a.sampleRate * 0.25; const buf = a.createBuffer(1, len, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  const s = a.createBufferSource(); s.buffer = buf;
  const f = a.createBiquadFilter(); f.type = "highpass"; f.frequency.value = 2500;
  const g = a.createGain(); g.gain.value = 0.35;
  s.connect(f).connect(g).connect(a.destination); s.start(t);
  for (let i = 0; i < 4; i++) tone(2500 + Math.random() * 3000 + combo * 150, 0.08 + Math.random() * 0.1, "sine", 0.05, 0, Math.random() * 0.12);
}

// ---------- level ----------
function buildLevel(level: number) {
  const grid: number[][] = []; // 0 free, 1 wall, 2 column, 3 hole
  for (let y = 0; y < N; y++) grid.push(new Array(N).fill(0));
  const start = { x: 4, y: 4 };
  const near = (x: number, y: number) => Math.abs(x - start.x) <= 1 && Math.abs(y - start.y) <= 1;
  const place = (type: number, count: number) => {
    let tries = 0;
    while (count > 0 && tries++ < 500) {
      const x = Math.floor(Math.random() * N), y = Math.floor(Math.random() * N);
      if (!isLight(x, y) || grid[y][x] || near(x, y)) continue;
      grid[y][x] = type; count--;
    }
  };
  place(1, 4 + level); place(2, 2 + Math.floor(level / 2)); place(3, 1 + Math.floor(level / 2));
  return {
    grid, start,
    target: 8 + level * 3,
    time: 60,
    enemies: Math.min(1 + level, 6),
    speed: 4 + level * 0.45,
  };
}

function freeCell(grid: number[][], x: number, y: number) {
  return x >= 0 && y >= 0 && x < N && y < N && grid[y][x] !== 1 && grid[y][x] !== 2;
}
function safeCell(grid: number[][], x: number, y: number) {
  return freeCell(grid, x, y) && grid[y][x] !== 3;
}
const mover = (x: number, y: number): Mover => ({ x, y, tx: x, ty: y, p: 0, moving: false, dir: null });
const pos = (m: Mover) => ({ x: m.x + (m.tx - m.x) * m.p, y: m.y + (m.ty - m.y) * m.p });

export default function BishopGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<Phase>("start");
  const [hud, setHud] = useState({ score: 0, lives: 3, level: 1, time: 60, broken: 0, target: 0, combo: 1, inv: 0 });
  const [best, setBest] = useState(0);
  const [bonuses, setBonuses] = useState<LevelBonus[]>([]);
  const [lastBonus, setLastBonus] = useState<LevelBonus | null>(null);
  const [showBonuses, setShowBonuses] = useState(false);
  const phaseRef = useRef<Phase>("start");
  const touchDir = useRef<Dir | null>(null);
  const game = useRef<any>(null);

  const setP = (p: Phase) => { phaseRef.current = p; setPhase(p); };

  useEffect(() => {
    setBest(Number(localStorage.getItem("alfil-best") || 0));
    setBonuses(loadBonuses());
  }, []);
  const nextLevel = () => { const g = game.current; if (!g) return; startLevel(g, g.level + 1); setP("playing"); };

  const startLevel = (g: any, level: number) => {
    const L = buildLevel(level);
    g.level = level; g.grid = L.grid; g.start = L.start; g.target = L.target; g.time = L.time;
    g.baseSpeed = L.speed; g.broken = 0; g.plates = []; g.spawnT = 0.5; g.combo = 1; g.inv = 0; g.grace = 1.5;
    g.player = mover(L.start.x, L.start.y);
    const corners = [[0, 0], [N - 1, N - 1], [0, N - 2], [N - 2, 0], [N - 1, 1], [1, N - 1]];
    g.enemies = [];
    for (let i = 0; i < L.enemies; i++) {
      let [x, y] = corners[i % corners.length];
      let t = 0;
      while ((!isLight(x, y) || !safeCell(g.grid, x, y)) && t++ < 200) { x = Math.floor(Math.random() * N); y = Math.floor(Math.random() * N); if (Math.abs(x - 4) + Math.abs(y - 4) < 5) x = 0; }
      g.enemies.push({ ...mover(x, y), dead: 0 });
    }
  };

  const newGame = () => {
    ac().resume();
    const g: any = { score: 0, lives: 3, particles: [], floaters: [], shake: 0, keys: new Set<string>(), lastDiag: null };
    startLevel(g, 1);
    if (game.current) { g.keys = game.current.keys; }
    game.current = g;
    setP("playing");
  };

  // input
  useEffect(() => {
    const diagKeys: Record<string, Dir> = {
      q: DIRS[0], e: DIRS[1], z: DIRS[2], c: DIRS[3],
      "7": DIRS[0], "9": DIRS[1], "1": DIRS[2], "3": DIRS[3],
      home: DIRS[0], pageup: DIRS[1], end: DIRS[2], pagedown: DIRS[3],
    };
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === "p" || k === "escape") {
        if (phaseRef.current === "playing") setP("paused");
        else if (phaseRef.current === "paused") setP("playing");
        return;
      }
      if ((k === " " || k === "enter") && (phaseRef.current === "start" || phaseRef.current === "over")) { newGame(); return; }
      if ((k === " " || k === "enter") && phaseRef.current === "levelup") { nextLevel(); return; }
      const g = game.current;
      if (!g) return;
      if (k.startsWith("arrow") || diagKeys[k] || "wasd".includes(k)) e.preventDefault();
      g.keys.add(k);
      if (diagKeys[k]) g.lastDiag = k;
    };
    const up = (e: KeyboardEvent) => game.current?.keys.delete(e.key.toLowerCase());
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    (window as any).__diagKeys = diagKeys;
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); };
  }, []);

  const heldDir = (g: any): Dir | null => {
    if (touchDir.current) return touchDir.current;
    const dk = (window as any).__diagKeys as Record<string, Dir>;
    if (g.lastDiag && g.keys.has(g.lastDiag)) return dk[g.lastDiag];
    for (const k of Object.keys(dk)) if (g.keys.has(k)) return dk[k];
    const u = g.keys.has("arrowup") || g.keys.has("w");
    const d = g.keys.has("arrowdown") || g.keys.has("s");
    const l = g.keys.has("arrowleft") || g.keys.has("a");
    const r = g.keys.has("arrowright") || g.keys.has("d");
    if ((u || d) && (l || r)) return { x: l ? -1 : 1, y: u ? -1 : 1 };
    return null;
  };

  // main loop
  useEffect(() => {
    const canvas = canvasRef.current!; const ctx = canvas.getContext("2d")!;
    let raf = 0; let last = performance.now(); let hudT = 0; let size = 0;

    const resize = () => {
      const w = wrapRef.current!.clientWidth;
      const h = window.innerHeight - 190;
      size = Math.max(260, Math.min(w, h, 720));
      const dpr = window.devicePixelRatio || 1;
      canvas.width = size * dpr; canvas.height = size * dpr;
      canvas.style.width = size + "px"; canvas.style.height = size + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize(); window.addEventListener("resize", resize);

    const burst = (g: any, x: number, y: number, gold: boolean) => {
      for (let i = 0; i < 22; i++) {
        const a = Math.random() * Math.PI * 2, s = 1.5 + Math.random() * 4;
        g.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1, life: 1, color: gold ? C.gold : i % 3 ? C.plate : C.rim, size: 0.05 + Math.random() * 0.08, rot: Math.random() * 6 });
      }
    };

    const loseLife = (g: any, why: string) => {
      g.lives--; g.combo = 1; g.shake = 0.4; g.grace = 2;
      tone(220, 0.4, "sawtooth", 0.15, -150);
      const pp = pos(g.player);
      g.floaters.push({ x: pp.x, y: pp.y, text: why, life: 1.2, color: C.enemy });
      g.player = mover(g.start.x, g.start.y);
      if (g.lives <= 0) {
        const b = Math.max(g.score, Number(localStorage.getItem("alfil-best") || 0));
        localStorage.setItem("alfil-best", String(b)); setBest(b);
        setP("over");
      }
    };

    const step = (m: Mover, speed: number, dt: number) => {
      if (!m.moving) return false;
      m.p += speed * dt;
      if (m.p >= 1) { m.x = m.tx; m.y = m.ty; m.p = 0; m.moving = false; return true; }
      return false;
    };
    const tryMove = (g: any, m: Mover, d: Dir, allowHole = true) => {
      const nx = m.x + d.x, ny = m.y + d.y;
      if (!freeCell(g.grid, nx, ny) || (!allowHole && g.grid[ny][nx] === 3)) return false;
      m.tx = nx; m.ty = ny; m.p = 0; m.moving = true; m.dir = d; return true;
    };

    const update = (g: any, dt: number) => {
      g.time -= dt; g.inv = Math.max(0, g.inv - dt); g.grace = Math.max(0, g.grace - dt);
      g.shake = Math.max(0, g.shake - dt);
      if (g.time <= 0) { g.time = 30; loseLife(g, "¡Tiempo!"); if (phaseRef.current !== "playing") return; }
      const speed = g.baseSpeed * (1 + (60 - Math.max(0, g.time)) / 150) * (g.inv > 0 ? 1.15 : 1);
      const pl: Mover = g.player;
      const want = heldDir(g);

      // instant reverse mid-move
      if (pl.moving && want && pl.dir && want.x === -pl.dir.x && want.y === -pl.dir.y) {
        const ox = pl.x, oy = pl.y; pl.x = pl.tx; pl.y = pl.ty; pl.tx = ox; pl.ty = oy; pl.p = 1 - pl.p; pl.dir = want;
      }
      const arrived = step(pl, speed, dt);
      if (arrived) {
        const cell = g.grid[pl.y][pl.x];
        if (cell === 3) { loseLife(g, "¡Al agujero!"); return; }
        const idx = g.plates.findIndex((p: Plate) => { const pp = pos(p); return Math.round(pp.x) === pl.x && Math.round(pp.y) === pl.y; });
        if (idx >= 0) {
          const p = g.plates[idx]; g.plates.splice(idx, 1);
          const pts = (p.gold ? 50 : 10) * g.combo;
          g.score += pts; g.broken++;
          burst(g, pl.x + 0.5, pl.y + 0.5, p.gold); smash(g.combo);
          g.floaters.push({ x: pl.x, y: pl.y, text: g.combo > 1 ? `+${pts} x${g.combo}` : `+${pts}`, life: 1, color: p.gold ? C.gold : C.player });
          g.combo = Math.min(g.combo + 1, 8);
          if (p.gold) { g.inv = 6; [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.15, "square", 0.08, 0, i * 0.07)); }
          g.shake = 0.12;
          if (g.broken >= g.target) {
            g.score += Math.ceil(g.time) * 5;
            tone(660, 0.2, "triangle", 0.15, 0); tone(880, 0.3, "triangle", 0.15, 0, 0.15);
            const nb = makeBonus(g.level, g.score);
            setLastBonus(nb); setBonuses(saveBonus(nb));
            setP("levelup");
            return;
          }
        }
      }
      if (!pl.moving) {
        const d = want || null;
        if (d) {
          if (!tryMove(g, pl, d)) {
            if (g.combo > 1) g.combo = 1;
            if (!g.bumped) { tone(120, 0.08, "square", 0.06); g.bumped = true; }
          } else {
            if (arrived && pl.dir && (d.x !== pl.dir.x || d.y !== pl.dir.y)) {}
            g.bumped = false;
          }
        } else { g.combo = 1; }
      }
      // combo breaks on turning
      if (arrived && want && pl.dir && (want.x !== pl.dir.x || want.y !== pl.dir.y)) g.combo = 1;

      // plates
      g.spawnT -= dt;
      const maxPlates = 3 + Math.min(g.level, 4);
      if (g.spawnT <= 0 && g.plates.length < maxPlates) {
        g.spawnT = 0.9 + Math.random() * 0.8;
        for (let t = 0; t < 50; t++) {
          const x = Math.floor(Math.random() * N), y = Math.floor(Math.random() * N);
          if (!isLight(x, y) || !safeCell(g.grid, x, y) || (x === pl.x && y === pl.y)) continue;
          if (g.plates.some((p: Plate) => p.x === x && p.y === y)) continue;
          const gold = Math.random() < 0.08 + (g.plates.some((p: Plate) => p.gold) ? -1 : 0);
          const rolling = !gold && Math.random() < 0.25 + g.level * 0.03;
          g.plates.push({ ...mover(x, y), gold, rolling, life: gold ? 7 : 6 + Math.random() * 3 });
          break;
        }
      }
      for (const p of g.plates as Plate[]) {
        p.life -= dt;
        if (p.rolling) {
          step(p, 1.3, dt);
          if (!p.moving) {
            const opts = DIRS.filter((d) => safeCell(g.grid, p.x + d.x, p.y + d.y));
            const keep = p.dir && opts.find((d) => d.x === p.dir!.x && d.y === p.dir!.y);
            const d = keep && Math.random() < 0.8 ? keep : opts[Math.floor(Math.random() * opts.length)];
            if (d) tryMove(g, p, d, false);
          }
        }
      }
      g.plates = g.plates.filter((p: Plate) => p.life > 0);
      // rolling plate touching player mid-path
      const ppos = pos(pl);

      // enemies
      const eSpeed = speed * 0.55 * (g.inv > 0 ? 0.6 : 1);
      for (const e of g.enemies as Enemy[]) {
        if (e.dead > 0) { e.dead -= dt; continue; }
        step(e, eSpeed, dt);
        if (!e.moving) {
          const opts = DIRS.filter((d) => safeCell(g.grid, e.x + d.x, e.y + d.y));
          if (opts.length) {
            let d: Dir;
            const keep = e.dir && opts.find((o) => o.x === e.dir!.x && o.y === e.dir!.y);
            if (Math.random() < 0.35) {
              const sgn = g.inv > 0 ? -1 : 1;
              opts.sort((a, b) => sgn * (Math.hypot(e.x + a.x - pl.x, e.y + a.y - pl.y) - Math.hypot(e.x + b.x - pl.x, e.y + b.y - pl.y)));
              d = opts[0];
            } else d = keep && Math.random() < 0.85 ? keep : opts[Math.floor(Math.random() * opts.length)];
            tryMove(g, e, d, false);
          }
        }
        const ep = pos(e);
        if (Math.hypot(ep.x - ppos.x, ep.y - ppos.y) < 0.6) {
          if (g.inv > 0) {
            e.dead = 5; g.score += 200;
            burst(g, ep.x + 0.5, ep.y + 0.5, true);
            g.floaters.push({ x: ep.x, y: ep.y, text: "+200", life: 1, color: C.gold });
            tone(300, 0.3, "square", 0.12, 600);
            const far = [[0, 0], [N - 1, N - 1], [0, N - 2], [N - 2, 0]].filter(([x, y]) => safeCell(g.grid, x, y) && isLight(x, y));
            const [fx, fy] = far.sort((a, b) => Math.hypot(b[0] - pl.x, b[1] - pl.y) - Math.hypot(a[0] - pl.x, a[1] - pl.y))[0] || [0, 0];
            Object.assign(e, mover(fx, fy));
          } else if (g.grace <= 0) { loseLife(g, "¡Ay!"); return; }
        }
      }

      for (const pa of g.particles as Particle[]) { pa.x += pa.vx * dt; pa.y += pa.vy * dt; pa.vy += 9 * dt; pa.life -= dt * 1.4; pa.rot += dt * 8; }
      g.particles = g.particles.filter((p: Particle) => p.life > 0);
      for (const f of g.floaters as Floater[]) { f.y -= dt * 0.8; f.life -= dt; }
      g.floaters = g.floaters.filter((f: Floater) => f.life > 0);
    };

    const drawBishop = (x: number, y: number, s: number, color: string, glow: string | null, alpha = 1) => {
      ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y);
      if (glow) { ctx.shadowColor = glow; ctx.shadowBlur = s * 0.5; }
      ctx.fillStyle = "rgba(0,0,0,0.18)"; ctx.beginPath(); ctx.ellipse(0, s * 0.36, s * 0.3, s * 0.08, 0, 0, 7); ctx.fill();
      ctx.fillStyle = color; ctx.strokeStyle = "#fff"; ctx.lineWidth = s * 0.04;
      ctx.beginPath(); ctx.roundRect(-s * 0.28, s * 0.22, s * 0.56, s * 0.12, s * 0.04); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-s * 0.16, s * 0.22); ctx.quadraticCurveTo(-s * 0.26, -s * 0.05, 0, -s * 0.28); ctx.quadraticCurveTo(s * 0.26, -s * 0.05, s * 0.16, s * 0.22); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -s * 0.33, s * 0.06, 0, 7); ctx.fill(); ctx.stroke();
      ctx.shadowBlur = 0; ctx.strokeStyle = "#fff"; ctx.lineWidth = s * 0.045;
      ctx.beginPath(); ctx.moveTo(-s * 0.05, -s * 0.12); ctx.lineTo(s * 0.08, -s * 0.02); ctx.stroke();
      ctx.restore();
    };

    const draw = (g: any, now: number) => {
      const cs = size / N;
      ctx.save();
      if (g && g.shake > 0) ctx.translate((Math.random() - 0.5) * g.shake * 20, (Math.random() - 0.5) * g.shake * 20);
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const L = isLight(x, y);
        ctx.fillStyle = L ? C.light : C.dark; ctx.fillRect(x * cs, y * cs, cs + 0.5, cs + 0.5);
        if (!L) { ctx.strokeStyle = C.darkLine; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x * cs + cs / 2, y * cs); ctx.lineTo(x * cs + cs / 2, y * cs + cs); ctx.moveTo(x * cs, y * cs + cs / 2); ctx.lineTo(x * cs + cs, y * cs + cs / 2); ctx.stroke(); }
      }
      if (!g) { ctx.restore(); return; }
      // diagonal guide lines
      ctx.strokeStyle = "rgba(63,127,191,0.08)"; ctx.lineWidth = 2;
      for (let k = -N; k < 2 * N; k += 2) { ctx.beginPath(); ctx.moveTo(k * cs + cs / 2, cs / 2); ctx.lineTo((k + N - 1) * cs + cs / 2, (N - 0.5) * cs); ctx.stroke(); ctx.beginPath(); ctx.moveTo(k * cs + cs / 2, cs / 2); ctx.lineTo((k - N + 1) * cs + cs / 2, (N - 0.5) * cs); ctx.stroke(); }
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const t = g.grid[y][x]; const cx = x * cs + cs / 2, cy = y * cs + cs / 2;
        if (t === 1) {
          ctx.fillStyle = C.wall; ctx.beginPath(); ctx.roundRect(x * cs + cs * 0.06, y * cs + cs * 0.14, cs * 0.88, cs * 0.8, cs * 0.1); ctx.fill();
          ctx.fillStyle = C.wallTop; ctx.beginPath(); ctx.roundRect(x * cs + cs * 0.06, y * cs + cs * 0.06, cs * 0.88, cs * 0.66, cs * 0.1); ctx.fill();
          ctx.strokeStyle = "rgba(255,255,255,0.25)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x * cs + cs * 0.2, y * cs + cs * 0.3); ctx.lineTo(x * cs + cs * 0.8, y * cs + cs * 0.3); ctx.stroke();
        } else if (t === 2) {
          ctx.fillStyle = "rgba(0,0,0,0.15)"; ctx.beginPath(); ctx.ellipse(cx, cy + cs * 0.3, cs * 0.35, cs * 0.1, 0, 0, 7); ctx.fill();
          ctx.fillStyle = C.column; ctx.beginPath(); ctx.roundRect(cx - cs * 0.25, cy - cs * 0.4, cs * 0.5, cs * 0.72, cs * 0.08); ctx.fill();
          ctx.fillStyle = "#c5ccd3"; ctx.fillRect(cx - cs * 0.32, cy - cs * 0.42, cs * 0.64, cs * 0.12); ctx.fillRect(cx - cs * 0.32, cy + cs * 0.24, cs * 0.64, cs * 0.1);
        } else if (t === 3) {
          const gr = ctx.createRadialGradient(cx, cy, cs * 0.05, cx, cy, cs * 0.42);
          gr.addColorStop(0, "#000"); gr.addColorStop(1, C.hole);
          ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(cx, cy, cs * 0.42, cs * 0.36, 0, 0, 7); ctx.fill();
        }
      }
      for (const p of g.plates as Plate[]) {
        const pp = pos(p); const cx = pp.x * cs + cs / 2, cy = pp.y * cs + cs / 2;
        const blink = p.life < 1.5 && Math.floor(now / 120) % 2 === 0;
        if (blink) continue;
        const spin = p.rolling ? now / 150 : 0;
        const pop = Math.min(1, (p.gold ? 7 : 6) - p.life + 0.5);
        ctx.save(); ctx.translate(cx, cy); ctx.scale(pop, pop);
        if (p.gold) { ctx.shadowColor = C.gold; ctx.shadowBlur = 15 + Math.sin(now / 150) * 6; }
        ctx.fillStyle = "rgba(0,0,0,0.15)"; ctx.beginPath(); ctx.ellipse(2, 4, cs * 0.36, cs * 0.3, 0, 0, 7); ctx.fill();
        ctx.rotate(spin);
        ctx.fillStyle = p.gold ? C.gold : C.plate; ctx.beginPath(); ctx.ellipse(0, 0, cs * 0.36, cs * 0.3, 0, 0, 7); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = p.gold ? "#fff3c4" : C.rim; ctx.lineWidth = cs * 0.04; ctx.beginPath(); ctx.ellipse(0, 0, cs * 0.3, cs * 0.24, 0, 0, 7); ctx.stroke();
        ctx.strokeStyle = p.gold ? "#c98a00" : "#9cc2e6"; ctx.lineWidth = cs * 0.02; ctx.beginPath(); ctx.ellipse(0, 0, cs * 0.17, cs * 0.13, 0, 0, 7); ctx.stroke();
        if (p.rolling) { ctx.fillStyle = C.rim; ctx.beginPath(); ctx.arc(cs * 0.24, 0, cs * 0.03, 0, 7); ctx.fill(); }
        ctx.restore();
      }
      for (const e of g.enemies as Enemy[]) {
        if (e.dead > 0) continue;
        const ep = pos(e);
        const scared = g.inv > 0;
        const col = scared ? (g.inv < 1.5 && Math.floor(now / 150) % 2 ? "#ffffff" : "#6a7fd0") : C.enemy;
        drawBishop(ep.x * cs + cs / 2, ep.y * cs + cs / 2 + Math.sin(now / 120 + e.x) * 2, cs, col, null, 1);
      }
      const pp = pos(g.player);
      const alpha = g.grace > 0 && Math.floor(now / 100) % 2 ? 0.4 : 1;
      drawBishop(pp.x * cs + cs / 2, pp.y * cs + cs / 2, cs * (g.inv > 0 ? 1.1 : 1), g.inv > 0 ? C.gold : C.player, g.inv > 0 ? C.gold : null, alpha);
      for (const pa of g.particles as Particle[]) {
        ctx.save(); ctx.globalAlpha = Math.max(0, pa.life); ctx.translate(pa.x * cs, pa.y * cs); ctx.rotate(pa.rot);
        ctx.fillStyle = pa.color; ctx.strokeStyle = "rgba(0,0,0,0.15)";
        const s = pa.size * cs; ctx.beginPath(); ctx.moveTo(-s, -s * 0.5); ctx.lineTo(s, -s * 0.2); ctx.lineTo(0, s); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();
      }
      ctx.textAlign = "center"; ctx.font = `bold ${Math.round(cs * 0.34)}px Fredoka, sans-serif`;
      for (const f of g.floaters as Floater[]) {
        ctx.globalAlpha = Math.max(0, Math.min(1, f.life)); ctx.fillStyle = f.color; ctx.strokeStyle = "#fff"; ctx.lineWidth = 4;
        ctx.strokeText(f.text, f.x * cs + cs / 2, f.y * cs + cs / 2); ctx.fillText(f.text, f.x * cs + cs / 2, f.y * cs + cs / 2);
      }
      ctx.globalAlpha = 1;
      ctx.restore();
    };

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const g = game.current;
      if (g && phaseRef.current === "playing") update(g, dt);
      draw(g, now);
      hudT += dt;
      if (g && hudT > 0.1) {
        hudT = 0;
        setHud({ score: g.score, lives: g.lives, level: g.level, time: Math.max(0, Math.ceil(g.time)), broken: g.broken, target: g.target, combo: g.combo, inv: Math.ceil(g.inv) });
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, []);

  // touch swipe (hold)
  const origin = useRef<{ x: number; y: number } | null>(null);
  const onPointerDown = (e: React.PointerEvent) => { origin.current = { x: e.clientX, y: e.clientY }; (e.target as Element).setPointerCapture?.(e.pointerId); };
  const onPointerMove = (e: React.PointerEvent) => {
    const o = origin.current; if (!o) return;
    const dx = e.clientX - o.x, dy = e.clientY - o.y;
    if (Math.hypot(dx, dy) > 18) {
      touchDir.current = { x: dx < 0 ? -1 : 1, y: dy < 0 ? -1 : 1 };
      origin.current = { x: e.clientX - dx * 0.3, y: e.clientY - dy * 0.3 };
    }
  };
  const onPointerUp = () => { origin.current = null; touchDir.current = null; };

  const pad = (d: Dir, label: string) => (
    <button
      key={label}
      aria-label={`Mover ${label}`}
      className="flex h-14 w-14 select-none items-center justify-center rounded-2xl bg-card text-2xl font-bold text-primary shadow-md active:scale-95 active:bg-accent"
      onPointerDown={(e) => { e.preventDefault(); touchDir.current = d; }}
      onPointerUp={() => (touchDir.current = null)}
      onPointerLeave={() => (touchDir.current = null)}
      onPointerCancel={() => (touchDir.current = null)}
    >{label}</button>
  );

  return (
    <div className="flex min-h-screen flex-col items-center bg-background px-3 py-3 text-foreground" style={{ touchAction: "none" }}>
      <header className="mb-2 flex w-full max-w-[720px] flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <GameMark className="h-11 w-11 shrink-0 drop-shadow-sm" />
          <h1 className="font-display text-2xl text-primary">Alfil Rompeplatos</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm font-semibold">
          <span className="rounded-full bg-card px-3 py-1 shadow-sm">Nivel {hud.level}</span>
          <span className="rounded-full bg-card px-3 py-1 shadow-sm">⭐ {hud.score}</span>
          <span className="rounded-full bg-card px-3 py-1 shadow-sm">{"❤️".repeat(Math.max(0, hud.lives)) || "—"}</span>
          <span className={`rounded-full px-3 py-1 shadow-sm ${hud.time <= 10 ? "bg-destructive text-destructive-foreground" : "bg-card"}`}>⏱ {hud.time}s</span>
          <span className="rounded-full bg-card px-3 py-1 shadow-sm">🍽 {hud.broken}/{hud.target}</span>
          {hud.combo > 1 && <span className="rounded-full bg-accent px-3 py-1 text-accent-foreground shadow-sm">x{hud.combo}</span>}
          {hud.inv > 0 && <span className="rounded-full bg-gold px-3 py-1 text-foreground shadow-sm">✨ {hud.inv}</span>}
          {phase === "playing" && <button onClick={() => setP("paused")} className="rounded-full bg-primary px-3 py-1 text-primary-foreground">Pausa</button>}
        </div>
      </header>

      <div ref={wrapRef} className="relative flex w-full max-w-[720px] justify-center">
        <canvas
          ref={canvasRef}
          className="rounded-2xl shadow-xl ring-4 ring-card"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        />
        {phase !== "playing" && (
          <div className="absolute inset-0 flex items-center justify-center p-4">
            <div className="max-w-md rounded-3xl bg-card/95 p-6 text-center shadow-2xl animate-scale-in">
              {phase === "start" && (<>
                <GameMark className="mx-auto h-28 w-28 drop-shadow-lg" />
                <h2 className="mt-2 font-display text-3xl text-primary">Alfil Rompeplatos</h2>
                <p className="mt-2 text-sm text-muted-foreground">Patina por las diagonales y rompe platos antes de que acabe el tiempo. Evita los alfiles rojos, los muros y los agujeros. ¡Los platos dorados te dan poder para embestir enemigos!</p>
                <ul className="mt-3 space-y-1 text-left text-sm">
                  <li>⌨️ <b>Q E Z C</b> o numérico <b>7 9 1 3</b></li>
                  <li>⌨️ Dos flechas a la vez (↑+← = ↖)</li>
                  <li>📱 Desliza en diagonal y mantén el dedo</li>
                  <li>🔥 Rompe seguidos sin frenar ni girar para combo</li>
                </ul>
                <button onClick={newGame} className="mt-5 rounded-full bg-primary px-8 py-3 text-lg font-bold text-primary-foreground shadow-lg hover-scale">¡Jugar!</button>
                {best > 0 && <p className="mt-3 text-xs text-muted-foreground">Récord: {best}</p>}
                {bonuses.length > 0 && <button onClick={() => setShowBonuses(true)} className="mt-2 rounded-full bg-secondary px-5 py-2 text-sm font-bold text-secondary-foreground">♗ Mis bonificaciones ({bonuses.length})</button>}
                <a href="/privacidad" className="mt-3 block text-xs text-muted-foreground underline">Política de privacidad</a>
              </>)}
              {phase === "paused" && (<>
                <h2 className="font-display text-3xl text-primary">Pausa</h2>
                <div className="mt-4 flex justify-center gap-3">
                  <button onClick={() => setP("playing")} className="rounded-full bg-primary px-6 py-2 font-bold text-primary-foreground">Seguir</button>
                  <button onClick={() => setP("start")} className="rounded-full bg-secondary px-6 py-2 font-bold text-secondary-foreground">Salir</button>
                </div>
              </>)}
              {phase === "levelup" && (<>
                <div className="text-5xl">🎉</div>
                <h2 className="font-display text-3xl text-primary">¡Nivel superado!</h2>
                <p className="mt-1 text-sm text-muted-foreground">Has ganado una bonificación de alfil. Escanea el QR o copia el código para canjearlo en otro juego.</p>
                {lastBonus && <div className="mt-3"><BonusCard b={lastBonus} /></div>}
                <button onClick={nextLevel} className="mt-4 rounded-full bg-primary px-8 py-3 text-lg font-bold text-primary-foreground shadow-lg hover-scale">Siguiente nivel</button>
              </>)}
              {phase === "over" && (<>
                <div className="text-5xl">💥</div>
                <h2 className="font-display text-3xl text-primary">Fin de la partida</h2>
                <p className="mt-2 text-lg">Puntos: <b>{hud.score}</b> · Nivel {hud.level}</p>
                <p className="text-sm text-muted-foreground">Récord: {best}</p>
                <button onClick={newGame} className="mt-4 rounded-full bg-primary px-8 py-3 text-lg font-bold text-primary-foreground shadow-lg hover-scale">Otra vez</button>
                {bonuses.length > 0 && <button onClick={() => setShowBonuses(true)} className="ml-2 mt-4 rounded-full bg-secondary px-5 py-3 text-sm font-bold text-secondary-foreground">♗ Bonificaciones</button>}
              </>)}
            </div>
          </div>
        )}
      </div>

      {showBonuses && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-4" onClick={() => setShowBonuses(false)}>
          <div className="max-h-[85vh] w-full max-w-md overflow-y-auto rounded-3xl bg-card p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-display text-2xl text-primary">♗ Bonificaciones de alfil</h3>
            <p className="mb-3 text-xs text-muted-foreground">Una por nivel superado; cuanto más alto el nivel, mayor la bonificación.</p>
            <div className="space-y-2">{bonuses.map((b) => <BonusCard key={b.level} b={b} compact />)}</div>
            <button onClick={() => setShowBonuses(false)} className="mt-4 w-full rounded-full bg-primary py-2 font-bold text-primary-foreground">Cerrar</button>
          </div>
        </div>
      )}

      <div className="mt-3 grid grid-cols-2 gap-3 md:hidden">
        {pad(DIRS[0], "↖")}{pad(DIRS[1], "↗")}{pad(DIRS[2], "↙")}{pad(DIRS[3], "↘")}
      </div>
    </div>
  );
}
