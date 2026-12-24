"use client";
import { useEffect, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";

export default function Timer() {
  const [seconds, setSeconds] = useState(0);
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!on) return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [on]);
  const two = (n: number) => String(n).padStart(2, "0");
  return (
    <div className="flex items-center gap-2 text-sm text-muted">
      <button className="cursor-pointer" aria-label={on ? "Pause timer" : "Start timer"} onClick={() => setOn(!on)}>{on ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}</button>
      <span className="font-mono">{two(Math.floor(seconds / 3600))}:{two(Math.floor(seconds / 60) % 60)}:{two(seconds % 60)}</span>
      <button className="cursor-pointer" aria-label="Reset timer" onClick={() => { setOn(false); setSeconds(0); }}><RotateCcw className="h-3.5 w-3.5" /></button>
    </div>
  );
}
