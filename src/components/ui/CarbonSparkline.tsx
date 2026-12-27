import React from "react";

/** Crisp Monochrome Carbon SVG sparkline for executive KPI Bento cards. */
export function CarbonSparkline({
  data,
  stroke = "currentColor",
  className = "w-24 h-9",
}: {
  data: number[];
  stroke?: string;
  className?: string;
}) {
  if (!data.length) return null;
  const max = Math.max(...data, 1);
  const min = Math.min(...data, 0);
  const span = max - min || 1;
  const w = 100;
  const h = 32;
  const pts = data.map((v, i) => {
    const x = (i / Math.max(data.length - 1, 1)) * w;
    const y = h - ((v - min) / span) * (h - 6) - 3;
    return [x, y] as const;
  });
  const line = pts
    .map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`)
    .join(" ");
  const area = `${line} L${w},${h} L0,${h} Z`;
  const uid = React.useId().replace(/:/g, "");

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={className} fill="none" preserveAspectRatio="none">
      <defs>
        <linearGradient id={`carbon-spark-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.16" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#carbon-spark-${uid})`} />
      <path d={line} stroke={stroke} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
