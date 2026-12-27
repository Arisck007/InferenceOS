import type { Decimal } from 'decimal.js'
import { PieChart } from 'lucide-react'
import { useMemo } from 'react'
import { useScope } from '../app/scope'
import { EmptyState } from '../components/EmptyState'
import { PageHeader } from '../components/PageHeader'
import { PageSkeleton } from '../components/PageSkeleton'
import { TEST_PORTFOLIO, useTestPortfolio } from '../data/market'
import { replay, valuate } from '../engine/holdings'
import { formatMoney, formatPercent } from '../lib/format'

export default function PortfolioPage() {
  const { portfolioId } = useScope()

  return (
    <>
      <PageHeader title="Portfolio" description="What do I own and how is each position doing?" />
      {portfolioId === TEST_PORTFOLIO.id ? (
        <TestHoldings />
      ) : (
        <EmptyState
          icon={PieChart}
          message={`No holdings yet. To see an example, choose ${TEST_PORTFOLIO.name} at the top.`}
        />
      )}
    </>
  )
}

const profitColor = (value: Decimal) => (value.isNegative() ? 'text-loss' : 'text-profit')

function TestHoldings() {
  const { currency } = useScope()
  const { data, isError, refetch } = useTestPortfolio(true)
  const valuation = useMemo(
    () => data && valuate(replay(data.transactions), new Map(data.quotes.map((q) => [q.symbol, q.price])), data.rate),
    [data],
  )

  if (isError) {
    return (
      <EmptyState
        icon={PieChart}
        message="The test portfolio could not be loaded."
        action={
          <button type="button" onClick={() => refetch()} className="rounded-control border border-line px-4 py-2 font-semibold hover:bg-hover">
            Try again
          </button>
        }
      />
    )
  }
  if (!data || !valuation) return <PageSkeleton />

  const money = (usd: Decimal, showPlus = false) =>
    formatMoney(currency === 'ILS' ? usd.times(data.rate) : usd, currency, showPlus)
  const asOf = new Date(data.quotes[0]?.asOf ?? 0).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })
  const summary = [
    { label: 'Net liquidity', value: money(valuation.netLiquidity) },
    { label: 'Invested', value: money(valuation.invested) },
    { label: 'Cash', value: money(valuation.cash) },
    { label: 'Unrealized P&L', value: money(valuation.profit, true), color: profitColor(valuation.profit) },
  ]

  return (
    <>
      <p className="mb-4 text-secondary">Invented data for testing and diagnostics. Prices as of {asOf}.</p>
      <dl className="mb-6 grid grid-cols-4 gap-4">
        {summary.map(({ label, value, color }) => (
          <div key={label} className="rounded-card border border-line bg-card px-5 py-4">
            <dt className="text-secondary">{label}</dt>
            <dd className={`mt-1 font-mono text-xl ${color ?? ''}`}>{value}</dd>
          </div>
        ))}
      </dl>
      <div className="rounded-card border border-line bg-card">
        <table className="w-full text-right">
          <thead className="text-secondary">
            <tr className="border-b border-line [&>th]:px-5 [&>th]:py-3 [&>th]:font-semibold">
              <th scope="col" className="text-left">Holding</th>
              <th scope="col">Shares</th>
              <th scope="col">Average cost</th>
              <th scope="col">Price</th>
              <th scope="col">Value</th>
              <th scope="col">Unrealized P&L</th>
              <th scope="col">Weight</th>
            </tr>
          </thead>
          <tbody className="font-mono">
            {valuation.holdings.map((holding) => (
              <tr key={holding.symbol} className="border-b border-line last:border-0 [&>td]:px-5 [&>td]:py-3">
                <th scope="row" className="px-5 text-left font-semibold">{holding.symbol}</th>
                <td>{holding.shares}</td>
                <td>{money(holding.averageCost)}</td>
                <td>{money(holding.price)}</td>
                <td>{money(holding.value)}</td>
                <td className={profitColor(holding.profit)}>
                  {money(holding.profit, true)} ({formatPercent(holding.profitPercent, true)})
                </td>
                <td>{formatPercent(holding.weight)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
