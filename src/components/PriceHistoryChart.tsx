'use client';

import type { PricePoint } from '@/types/travel';

interface PriceHistoryChartProps {
  points: PricePoint[];
  typicalPrice: number;
  currentPrice: number;
}

export function PriceHistoryChart({
  points,
  typicalPrice,
  currentPrice,
}: PriceHistoryChartProps) {
  if (!points || points.length === 0) return null;

  const width = 460;
  const height = 160;
  const padX = 28;
  const padY = 20;

  const prices = points.map((p) => p.price).concat([typicalPrice, currentPrice]);
  const minVal = Math.max(0, Math.min(...prices) * 0.9);
  const maxVal = Math.max(...prices) * 1.08;
  const range = Math.max(1, maxVal - minVal);

  const coords = points.map((pt, idx) => {
    const x =
      points.length === 1
        ? width / 2
        : padX + (idx / (points.length - 1)) * (width - padX * 2);
    const y =
      height - padY - ((pt.price - minVal) / range) * (height - padY * 2);
    return { x, y, ...pt };
  });

  const polyline = coords.map((c) => `${c.x},${c.y}`).join(' ');
  const areaPath =
    `M ${coords[0].x},${height - padY} ` +
    coords.map((c) => `L ${c.x},${c.y}`).join(' ') +
    ` L ${coords[coords.length - 1].x},${height - padY} Z`;

  const typicalY =
    height - padY - ((typicalPrice - minVal) / range) * (height - padY * 2);

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-44 overflow-visible"
        role="img"
        aria-label="Historical price chart"
      >
        <defs>
          <linearGradient id="dealArea" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#4f46e5" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#4f46e5" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* Typical average price reference line */}
        <line
          x1={padX}
          x2={width - padX}
          y1={typicalY}
          y2={typicalY}
          stroke="#94a3b8"
          strokeDasharray="4 4"
          strokeWidth="1.5"
        />
        <text
          x={width - padX}
          y={typicalY - 5}
          textAnchor="end"
          className="fill-slate-500 text-[10px] font-medium"
        >
          Avg ${typicalPrice}
        </text>

        <path d={areaPath} fill="url(#dealArea)" />
        <polyline
          fill="none"
          stroke="#4f46e5"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={polyline}
        />

        {coords.map((c, idx) => {
          const isLast = idx === coords.length - 1;
          return (
            <g key={`${c.date}-${idx}`}>
              <circle
                cx={c.x}
                cy={c.y}
                r={isLast ? 5 : 3.5}
                className={
                  isLast
                    ? 'fill-emerald-500 stroke-white stroke-2'
                    : 'fill-indigo-600 stroke-white stroke-1'
                }
              />
              <text
                x={c.x}
                y={height - 4}
                textAnchor="middle"
                className="fill-slate-400 text-[10px]"
              >
                {c.date}
              </text>
              {(isLast || idx === 0) && (
                <text
                  x={c.x}
                  y={c.y - 9}
                  textAnchor="middle"
                  className={
                    isLast
                      ? 'fill-emerald-700 text-[11px] font-bold'
                      : 'fill-slate-600 text-[10px] font-medium'
                  }
                >
                  ${c.price}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
