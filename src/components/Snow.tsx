"use client";
import { useEffect, useState } from "react";

type Flake = { left: number; size: number; dur: number; delay: number; char: string };

export default function Snow() {
  const [flakes, setFlakes] = useState<Flake[]>([]);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const n = window.innerWidth < 640 ? 18 : 36;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFlakes(Array.from({ length: n }, () => ({
      left: Math.random() * 100, size: 8 + Math.random() * 14, dur: 9 + Math.random() * 14, delay: -Math.random() * 20,
      char: Math.random() > 0.5 ? "❄" : "•",
    })));
  }, []);
  return (
    <div className="snowfall" aria-hidden="true">
      {flakes.map((f, i) => (
        <i key={i} style={{ left: `${f.left}%`, fontSize: f.size, animationDuration: `${f.dur}s`, animationDelay: `${f.delay}s` }}>{f.char}</i>
      ))}
    </div>
  );
}
