import { useRef, useState } from "react";
import { QRCodeSVG, QRCodeCanvas } from "qrcode.react";
import type { LevelBonus } from "@/lib/bonus";

export function BonusCard({ b, compact = false }: { b: LevelBonus; compact?: boolean }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);
  const copy = () => {
    const cv = wrap.current?.querySelector("canvas");
    if (!cv) return;
    const done = () => { setCopied(true); setTimeout(() => setCopied(false), 1500); };
    const download = () => cv.toBlob((bl) => {
      if (!bl) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(bl); a.download = `alfil-qr-nivel-${b.level}.png`; a.click(); done();
    }, "image/png");
    if (typeof ClipboardItem === "undefined" || !navigator.clipboard?.write) return download();
    const blob = new Promise<Blob>((res, rej) => cv.toBlob((x) => (x ? res(x) : rej()), "image/png"));
    navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]).then(done).catch(download);
  };
  return (
    <div ref={wrap} className="flex items-center gap-3 rounded-2xl bg-secondary p-3 text-left">
      <div className="shrink-0 rounded-lg bg-card p-1.5">
        <QRCodeSVG value={b.qr} size={compact ? 64 : 96} level="M" />
      </div>
      <QRCodeCanvas value={b.qr} size={512} marginSize={4} level="M" className="hidden" />
      <div className="min-w-0 flex-1">
        <div className="font-display text-base font-semibold text-primary">{b.title}</div>
        <div className="text-xs text-muted-foreground">{b.effect}</div>
        <button onClick={copy} className="mt-2 rounded-full bg-primary px-3 py-1 text-xs font-bold text-primary-foreground">
          {copied ? "¡QR copiado!" : "Copiar QR"}
        </button>
      </div>
    </div>
  );
}
