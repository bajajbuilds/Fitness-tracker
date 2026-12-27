import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { num, shortDate, sum, toDate, type Point, type Week } from './logic'

function useWidth() {
  const ref = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(340)
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(Math.max(240, e.contentRect.width)))
    ro.observe(ref.current!)
    return () => ro.disconnect()
  }, [])
  return [ref, w] as const
}
/** Round axis steps: 1, 2, 2.5 or 5 times a power of ten. */
const ticks = (lo: number, hi: number, n = 4) => {
  const raw = (hi - lo || 1) / n, p = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * p).find((s) => s >= raw)!
  const out = []
  for (let v = Math.floor(lo / step) * step; v < hi + step - 1e-9; v += step) out.push(v)
  return out
}
const H = 210, L = 38, R = 16, T = 26, B = 28

export function LineChart({ points, unit, label, week, best: showBest = true }: {
  points: Point[]; unit: string; label: string; week?: boolean; best?: boolean
}) {
  const [ref, W] = useWidth()
  const [hot, setHot] = useState<number | null>(null)
  const vals = points.map((p) => p.value)
  const lo = Math.min(...vals), hi = Math.max(...vals)
  const pad = Math.max((hi - lo) * 0.2, hi * 0.04, 1)
  const ys = ticks(Math.max(0, lo - pad), hi + pad * 0.5)
  const t = points.map((p) => toDate(p.date).getTime())
  const x = (i: number) => (points.length === 1 ? (L + W - R) / 2 : L + 8 + ((t[i] - t[0]) / (t.at(-1)! - t[0] || 1)) * (W - L - R - 16))
  const y = (v: number) => T + (1 - (v - ys[0]) / (ys.at(-1)! - ys[0])) * (H - T - B)
  const best = vals.indexOf(hi), end = points.length - 1
  const at = hot != null && hot <= end ? hot : null
  const move = (e: PointerEvent) => {
    const px = e.clientX - ref.current!.getBoundingClientRect().left
    setHot(points.reduce((b, _, i) => (Math.abs(x(i) - px) < Math.abs(x(b) - px) ? i : b), 0))
  }
  const anchor = (i: number) => (x(i) > W - 60 ? 'end' : x(i) < L + 40 ? 'start' : 'middle')
  return (
    <div className="chart" ref={ref} onPointerMove={move} onPointerDown={move} onPointerLeave={() => setHot(null)}>
      <svg width={W} height={H} role="img" aria-label={label}>
        {ys.map((v) => <g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} className="grid" /><text x={L - 8} y={y(v) + 4} textAnchor="end">{num(v)}</text></g>)}
        <text x={x(0)} y={H - 6} textAnchor={points.length === 1 ? 'middle' : 'start'}>{shortDate(points[0].date)}</text>
        {end > 0 && x(end) - x(0) > 100 && <text x={x(end)} y={H - 6} textAnchor="end">{shortDate(points[end].date)}</text>}
        {at != null && <line x1={x(at)} x2={x(at)} y1={T} y2={H - B} className="cross" />}
        <polyline points={points.map((p, i) => `${x(i)},${y(p.value)}`).join(' ')} className="line-mark" />
        {points.map((p, i) => <circle key={i} cx={x(i)} cy={y(p.value)} r={i === at || (showBest && i === best) || i === end ? 5 : points.length > 24 ? 0 : 3.5} className="dot" />)}
        {at == null && showBest && <text className="mark" x={x(best)} y={y(hi) - 11} textAnchor={anchor(best)}>Best {num(hi)} {unit}</text>}
        {at == null && !showBest && <text className="mark" x={x(end)} y={y(vals[end]) + (end && vals[end - 1] > vals[end] ? 21 : -11)} textAnchor="end">Latest {num(vals[end])} {unit}</text>}
      </svg>
      {at != null && (
        <div className="tip-box" style={x(at) > W / 2 ? { right: W - x(at) + 10 } : { left: x(at) + 10 }}>
          <b>{num(points[at].value)} {unit}</b><span>{week ? 'Week of ' : ''}{shortDate(points[at].date)}</span><span>{points[at].detail}</span>
        </div>
      )}
    </div>
  )
}

export interface Series { name: string; color: string; of: (w: Week) => number }
/** Weekly columns, stacked when there is more than one series. */
export function WeekBars({ weeks, series, unit, label }: { weeks: Week[]; series: Series[]; unit: (n: number) => string; label: string }) {
  const [ref, W] = useWidth()
  const [hot, setHot] = useState<number | null>(null)
  const totals = weeks.map((w) => sum(series.map((s) => s.of(w))))
  const top = Math.max(...totals, 1)
  const ys = ticks(0, top, top < 4 ? top : 4)
  const slot = (W - L - R) / weeks.length, bw = Math.min(26, slot - 2)
  const y = (v: number) => T + (1 - v / ys.at(-1)!) * (H - T - B)
  const every = Math.ceil(weeks.length / Math.max(2, Math.floor((W - L - R) / 62)))
  const at = hot != null && hot < weeks.length ? hot : null
  const move = (e: PointerEvent) => {
    const i = Math.floor((e.clientX - ref.current!.getBoundingClientRect().left - L) / slot)
    setHot(i >= 0 && i < weeks.length ? i : null)
  }
  const mid = (i: number) => L + slot * (i + 0.5)
  return (
    <div className="chart" ref={ref} onPointerMove={move} onPointerDown={move} onPointerLeave={() => setHot(null)}>
      <svg width={W} height={H} role="img" aria-label={label}>
        {ys.map((v) => <g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} className="grid" /><text x={L - 8} y={y(v) + 4} textAnchor="end">{num(v)}</text></g>)}
        {weeks.map((w, i) => {
          let base = 0
          const live = series.filter((s) => s.of(w) > 0)
          return (
            <g key={w.start} opacity={at == null || at === i ? 1 : 0.45}>
              {live.map((s, k) => {
                const y0 = y(base), y1 = y((base += s.of(w)))
                const h = Math.max(1, y0 - y1 - (k ? 2 : 0)), r = k === live.length - 1 ? Math.min(4, h, bw / 2) : 0
                const x0 = mid(i) - bw / 2
                return <path key={s.name} fill={s.color} d={`M${x0},${y1 + h}v${r - h}q0,${-r} ${r},${-r}h${bw - 2 * r}q${r},0 ${r},${r}v${h - r}z`} />
              })}
              {(weeks.length - 1 - i) % every === 0 && <text x={mid(i)} y={H - 6} textAnchor={mid(i) > W - 30 ? 'end' : 'middle'}>{shortDate(w.start)}</text>}
            </g>
          )
        })}
      </svg>
      {at != null && (
        <div className="tip-box" style={mid(at) > W / 2 ? { right: W - mid(at) + 16 } : { left: mid(at) + 16 }}>
          <b>{unit(totals[at])}</b><span>Week of {shortDate(weeks[at].start)}</span>
          {series.length > 1 && series.filter((s) => s.of(weeks[at]) > 0).map((s) => <span key={s.name}><i style={{ background: s.color }} />{s.name}: {unit(s.of(weeks[at]))}</span>)}
        </div>
      )}
    </div>
  )
}
