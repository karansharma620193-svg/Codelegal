"use client";
import { useRef, useState, type ReactNode } from "react";

/** Two panes with a draggable divider from `lg` up; stacked on small screens. */
export default function Split({ first, second, vertical = false, initial = 50 }: { first: ReactNode; second: ReactNode; vertical?: boolean; initial?: number }) {
  const [size, setSize] = useState(initial);
  const box = useRef<HTMLDivElement>(null);
  const clamp = (n: number) => setSize(Math.min(80, Math.max(20, n)));
  return (
    <div ref={box} className={`flex h-full min-h-0 min-w-0 flex-col gap-2 lg:gap-0 ${vertical ? "" : "lg:flex-row"}`} style={{ "--size": `${size}%` } as React.CSSProperties}>
      <div className="min-h-0 min-w-0 lg:basis-(--size) lg:shrink-0 lg:grow-0">{first}</div>
      <div role="separator" tabIndex={0} aria-label="Resize panels" aria-orientation={vertical ? "horizontal" : "vertical"} aria-valuenow={Math.round(size)}
        className={`hidden shrink-0 touch-none items-center justify-center lg:flex ${vertical ? "h-2 cursor-row-resize" : "w-2 cursor-col-resize"} group`}
        onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
        onPointerMove={(e) => {
          if (!e.currentTarget.hasPointerCapture(e.pointerId) || !box.current) return;
          const r = box.current.getBoundingClientRect();
          clamp(vertical ? ((e.clientY - r.top) / r.height) * 100 : ((e.clientX - r.left) / r.width) * 100);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft" || e.key === "ArrowUp") clamp(size - 5);
          if (e.key === "ArrowRight" || e.key === "ArrowDown") clamp(size + 5);
        }}>
        <span className={`rounded-full bg-line group-hover:bg-brand ${vertical ? "h-0.5 w-10" : "h-10 w-0.5"}`} />
      </div>
      <div className="min-h-0 min-w-0 flex-1">{second}</div>
    </div>
  );
}
