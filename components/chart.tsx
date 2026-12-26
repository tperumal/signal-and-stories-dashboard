"use client";

import { useEffect, useRef, useState } from "react";
import type { ChartSpec } from "@/lib/charts";
import { axis, day, monthYear, quarter, units } from "@/lib/format";

const COLORS = ["#07473b", "#d9480f"];
const H = 220;
const PAD = { top: 12, right: 10, bottom: 26, left: 44 };

function ticksFor(min: number, max: number) {
  const rough = (max - min) / 3 || 1;
  const base = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * base).find((s) => s >= rough)!;
  const ticks: number[] = [];
  for (let i = Math.floor(min / step); i <= Math.ceil(max / step); i++) ticks.push(i * step);
  return ticks;
}

export function Chart({ spec }: { spec: ChartSpec }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(342);
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    if (!box.current) return;
    const watch = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    watch.observe(box.current);
    return () => watch.disconnect();
  }, []);

  const { lines, unit, bars } = spec;
  const dates = lines[0].points.map((p) => p.date);
  const values = lines.flatMap((l) => l.points.flatMap((p) => (p.value === null ? [] : [p.value])));
  const ticks = ticksFor(Math.min(...values, ...(bars ? [0] : [])), Math.max(...values, ...(bars ? [0] : [])));
  const [low, high] = [ticks[0], ticks[ticks.length - 1]];
  const last = dates.length - 1;
  const inset = bars ? (width - PAD.left - PAD.right) / dates.length / 2 : 0;
  const x = (i: number) => PAD.left + inset + (i / last) * (width - PAD.left - PAD.right - inset * 2);
  const y = (v: number) => PAD.top + ((high - v) / (high - low)) * (H - PAD.top - PAD.bottom);
  const label = spec.weekly ? day : spec.quarterly ? quarter : monthYear;

  const path = (points: ChartSpec["lines"][number]["points"]) => {
    let d = "";
    let drawing = false;
    points.forEach((p, i) => {
      if (p.value === null) {
        drawing = false;
        return;
      }
      d += `${drawing ? "L" : "M"}${x(i).toFixed(1)} ${y(p.value).toFixed(1)}`;
      drawing = true;
    });
    return d;
  };

  const move = (clientX: number) => {
    const left = box.current!.getBoundingClientRect().left;
    const i = Math.round(((clientX - left - PAD.left - inset) / (width - PAD.left - PAD.right - inset * 2)) * last);
    setActive(Math.max(0, Math.min(last, i)));
  };

  return (
    <figure className="chart">
      <h2>{spec.title}</h2>
      {lines.length > 1 && (
        <ul className="legend">
          {lines.map((l, i) => (
            <li key={l.name}>
              <span style={{ background: COLORS[i] }} />
              {l.name} <strong>{l.value}</strong>
            </li>
          ))}
        </ul>
      )}
      <div
        ref={box}
        className="plot"
        onPointerMove={(e) => move(e.clientX)}
        onPointerDown={(e) => move(e.clientX)}
        onPointerLeave={() => setActive(null)}
      >
        <svg width={width} height={H} role="img" aria-label={`${spec.title}. ${lines.map((l) => `${l.name}: ${l.value}`).join(". ")}. The numbers are listed below the chart.`}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} stroke={bars && t === 0 ? "#51605c" : "#dfe6e3"} />
              <text x={0} y={y(t) + 4}>{axis[unit](t)}</text>
            </g>
          ))}
          {[0, Math.round(last / 2), last].map((i, n) => (
            <text key={i} x={x(i)} y={H - 4} textAnchor={(["start", "middle", "end"] as const)[n]}>{(spec.quarterly ? quarter : monthYear)(dates[i])}</text>
          ))}
          {active !== null && !bars && <line x1={x(active)} x2={x(active)} y1={PAD.top} y2={H - PAD.bottom} stroke="#8a8a92" />}
          {bars &&
            lines[0].points.map((p, i) => {
              if (p.value === null) return null;
              const [top, base] = [y(Math.max(p.value, 0)), y(Math.min(p.value, 0))];
              return (
                <rect
                  key={p.date} x={x(i) - inset + 1.5} width={Math.max(inset * 2 - 3, 2)} y={top} height={Math.max(base - top, 2)} rx={2}
                  fill={COLORS[p.value < 0 ? 1 : 0]} opacity={active === null || active === i ? 1 : 0.45}
                />
              );
            })}
          {!bars && lines.map((l, i) => {
            const end = l.points.findLastIndex((p) => p.value !== null);
            const dot = active !== null ? active : end;
            const value = l.points[dot].value;
            return (
              <g key={l.name}>
                <path d={path(l.points)} fill="none" stroke={COLORS[i]} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
                {value !== null && <circle cx={x(dot)} cy={y(value)} r={5} fill={COLORS[i]} stroke="#fff" strokeWidth={2} />}
              </g>
            );
          })}
        </svg>
        {active !== null && (
          <div className="tip" style={{ left: Math.max(72, Math.min(width - 72, x(active))) }}>
            {label(dates[active])}
            {lines.map((l) => (
              <span key={l.name}>
                {lines.length > 1 && `${l.name} `}
                <strong>{l.points[active].value === null ? "not published" : units[unit](l.points[active].value)}</strong>
              </span>
            ))}
          </div>
        )}
      </div>
      <figcaption>{spec.note}</figcaption>
      <details>
        <summary>See the numbers</summary>
        <div className="numbers">
          <table>
            <thead>
              <tr>
                <th scope="col">Date</th>
                {lines.map((l) => <th scope="col" key={l.name}>{l.name}</th>)}
              </tr>
            </thead>
            <tbody>
              {dates.map((date, i) => ({ date, i })).reverse().map(({ date, i }) => (
                <tr key={date}>
                  <th scope="row">{label(date)}</th>
                  {lines.map((l) => <td key={l.name}>{l.points[i].value === null ? "–" : units[unit](l.points[i].value)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
