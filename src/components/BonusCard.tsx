import { QRCodeSVG } from "qrcode.react";
import type { LevelBonus } from "@/lib/bonus";

export function BonusCard({ b, compact = false }: { b: LevelBonus; compact?: boolean }) {
  const json = JSON.stringify(b.payload ?? JSON.parse(b.code), null, 2);
  const copy = async () => {
    try { await navigator.clipboard.writeText(json); alert("Código copiado. Pégalo en Chess Club Manager."); } catch { /* sin portapapeles */ }
  };
  return (
    <div className="flex items-start gap-3 rounded-2xl bg-secondary p-3 text-left">
      <div className="shrink-0 rounded-lg bg-card p-1.5">
        <QRCodeSVG value={b.qr} size={compact ? 64 : 96} level="M" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="font-display text-base font-semibold text-primary">{b.title}</div>
        <div className="text-xs text-muted-foreground">{b.effect}</div>
        <pre className="mt-1 overflow-x-auto whitespace-pre rounded-lg bg-card p-2 font-mono text-[11px] leading-snug">{json}</pre>
        <button onClick={copy} className="mt-1 rounded-full bg-primary px-3 py-1 text-xs font-bold text-primary-foreground">Copiar código</button>
      </div>
    </div>
  );
}
