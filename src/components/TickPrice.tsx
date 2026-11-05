import { useEffect, useRef, useState, type ReactNode } from "react";

/** Wraps a price and briefly flashes green/red whenever the value ticks up/down. */
export function TickPrice({ value, children, className = "" }: { value: number; children: ReactNode; className?: string }) {
  const prev = useRef(value);
  const [dir, setDir] = useState<"up" | "down" | null>(null);
  useEffect(() => {
    if (prev.current && value && value !== prev.current) {
      setDir(value > prev.current ? "up" : "down");
      const t = setTimeout(() => setDir(null), 700);
      prev.current = value;
      return () => clearTimeout(t);
    }
    prev.current = value;
  }, [value]);
  const tone = dir === "up" ? "bg-bull/25 text-bull" : dir === "down" ? "bg-bear/25 text-bear" : "";
  return (
    <span className={`rounded px-1 -mx-1 transition-colors duration-700 ${tone} ${className}`}>{children}</span>
  );
}
