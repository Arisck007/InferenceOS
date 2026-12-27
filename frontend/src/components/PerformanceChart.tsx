import { useState } from 'react'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Decimal } from 'decimal.js'
import type { Currency } from '../app/scope'
import { inRange, ranges, type PerformancePoint, type Range } from '../engine/performance'
import { formatDate, formatMoney, formatPercent, profitColor } from '../lib/format'

const color = (name: string) => `rgb(var(--color-${name}))`
const axis = { tickLine: false, axisLine: false, tick: { fill: color('secondary'), fontSize: 12 }, minTickGap: 48 }

/** Portfolio value over time, with the return of the chosen range. */
export default function PerformanceChart({ points, currency }: { points: PerformancePoint[]; currency: Currency }) {
  const [range, setRange] = useState<Range>('ALL')
  const { points: shown, returnPercent } = inRange(points, range)
  const data = shown.map(({ date, value }) => ({ date, value: value.toNumber() }))
  const compact = new Intl.NumberFormat('en-US', { style: 'currency', currency, currencyDisplay: 'narrowSymbol', notation: 'compact', maximumFractionDigits: 1 })
  const first = shown[0]
  const last = shown.at(-1)

  return (
    <section aria-labelledby="performance" className="mb-6 rounded-card border border-line bg-card p-5">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 id="performance" className="font-heading text-lg font-medium">Portfolio value</h2>
          <p className="text-secondary">
            Return in this range <span className={`font-mono ${profitColor(returnPercent)}`}>{formatPercent(returnPercent, true)}</span>
          </p>
        </div>
        <div role="group" aria-label="Chart range" className="flex rounded-control border border-line p-0.5">
          {ranges.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={option === range}
              onClick={() => setRange(option)}
              className={`rounded-lg px-3 py-1 font-mono ${option === range ? 'bg-brand-hover text-white' : 'text-secondary hover:text-primary'}`}
            >
              {option}
            </button>
          ))}
        </div>
      </div>
      {first && last && (
        <div
          role="img"
          aria-label={`Portfolio value from ${formatMoney(first.value, currency)} on ${formatDate(first.date)} to ${formatMoney(last.value, currency)} on ${formatDate(last.date)}`}
          className="h-72"
        >
          <ResponsiveContainer>
            <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
              <CartesianGrid vertical={false} stroke={color('line')} />
              <XAxis dataKey="date" tickFormatter={(date: string) => formatDate(date, false)} {...axis} />
              <YAxis domain={['auto', 'auto']} width={64} tickFormatter={(value: number) => compact.format(value)} {...axis} />
              <Tooltip
                cursor={{ stroke: color('secondary') }}
                content={({ active, payload }) => {
                  const point = active ? (payload[0]?.payload as (typeof data)[number] | undefined) : undefined
                  return point ? (
                    <div className="rounded-control border border-line bg-overlay px-3 py-2 shadow-lg">
                      <p className="font-mono font-semibold">{formatMoney(new Decimal(point.value), currency)}</p>
                      <p className="text-secondary">{formatDate(point.date)}</p>
                    </div>
                  ) : null
                }}
              />
              <Line dataKey="value" type="linear" stroke={color('brand')} strokeWidth={2} dot={data.length === 1} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  )
}
