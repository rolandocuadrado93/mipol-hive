import type { CSSProperties, ReactNode } from "react";

// Hexagon geometry. radius = distance from the center to a corner.
const SQRT3 = Math.sqrt(3);
const r2 = (n: number) => Math.round(n * 100) / 100;
type Orientation = "flat" | "pointy";

function hexPath(x: number, y: number, radius: number, orientation: Orientation, rounding = 0.18) {
  const v = Array.from({ length: 6 }, (_, i) => {
    const a = (((orientation === "pointy" ? -90 : 0) + 60 * i) * Math.PI) / 180;
    return [x + radius * Math.cos(a), y + radius * Math.sin(a)];
  });
  const toward = (a: number[], b: number[]) => `${r2(a[0] + (b[0] - a[0]) * rounding)} ${r2(a[1] + (b[1] - a[1]) * rounding)}`;
  return (
    v.map((p, i) => `${i ? "L" : "M"}${toward(p, v[(i + 5) % 6])}Q${r2(p[0])} ${r2(p[1])} ${toward(p, v[(i + 1) % 6])}`).join("") + "Z"
  );
}

const FILL = {
  brand: ["var(--brand)", "var(--on-brand)"],
  soft: ["var(--brand-soft)", "var(--ink)"],
  ink: ["var(--ink)", "var(--bg)"],
  accent: ["var(--accent)", "#ffffff"],
  white: ["var(--surface)", "var(--ink)"],
  outline: ["none", "var(--ink)"],
} as const;
export type HexTone = keyof typeof FILL;

export function Hexagon({ size, tone = "brand", orientation = "pointy", label, children }: {
  size: number;
  tone?: HexTone;
  orientation?: Orientation;
  label?: string;
  children?: ReactNode;
}) {
  const short = r2((size * SQRT3) / 2);
  const [w, h] = orientation === "pointy" ? [short, size] : [size, short];
  const outline = tone === "outline";
  const thickness = Math.max(2, size * 0.035);
  const [fill, text] = FILL[tone];
  return (
    <span className="hex" style={{ width: w, height: h, color: text }} role={label ? "img" : undefined} aria-label={label}>
      <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} aria-hidden="true">
        <path
          d={hexPath(w / 2, h / 2, size / 2 - (outline ? thickness / 2 : 0), orientation)}
          fill={fill}
          stroke={outline ? "var(--line-strong)" : undefined}
          strokeWidth={outline ? thickness : undefined}
        />
      </svg>
      {children}
    </span>
  );
}

const KEYS: Record<string, HexTone> = { "#": "brand", a: "accent", s: "soft", o: "outline" };

/** A cluster of cells. Each character in the map is a cell: # brand, a accent, s soft, o outline. */
export function HoneycombPattern({ cell, map, style }: { cell: number; map: string[]; style?: CSSProperties }) {
  const radius = cell / 2;
  const width = radius * SQRT3;
  const gap = cell * 0.08;
  const dx = width + gap;
  const dy = 1.5 * radius + (gap * SQRT3) / 2;
  const W = r2(Math.max(...map.map((line) => line.length)) * dx + dx / 2);
  const H = r2((map.length - 1) * dy + 2 * radius);
  const thickness = Math.max(1.5, cell * 0.05);
  return (
    <svg className="honeycomb" viewBox={`0 0 ${W} ${H}`} width={W} height={H} style={style} aria-hidden="true">
      {map.flatMap((line, i) =>
        [...line].map((c, j) => {
          const tone = KEYS[c];
          if (!tone) return null;
          const outline = tone === "outline";
          return (
            <path
              key={`${i}-${j}`}
              d={hexPath(j * dx + width / 2 + (i % 2 ? dx / 2 : 0), radius + i * dy, outline ? radius - thickness / 2 : radius, "pointy")}
              fill={FILL[tone][0]}
              stroke={outline ? "var(--line-strong)" : undefined}
              strokeWidth={outline ? thickness : undefined}
            />
          );
        }),
      )}
    </svg>
  );
}

export function Sticker({ text, size }: { text: string; size: number }) {
  const h = r2((size * SQRT3) / 2);
  const s = r2(size * 0.045);
  const fontSize = r2(Math.min(size * 0.34, (size * 0.78) / (text.length * 0.62)));
  return (
    <span className="sticker" style={{ width: size + s, height: h + s }}>
      <svg viewBox={`0 0 ${size + s} ${h + s}`} width={size + s} height={h + s} aria-hidden="true">
        <path d={hexPath(size / 2 + s, h / 2 + s, size / 2, "flat")} fill="var(--shadow)" />
        <path d={hexPath(size / 2, h / 2, size / 2, "flat")} fill="var(--brand)" />
      </svg>
      <span style={{ width: size, height: h, fontSize: fontSize }}>{text}</span>
    </span>
  );
}
