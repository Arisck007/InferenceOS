import type { Decimal } from 'decimal.js'
import { PieChart } from 'lucide-react'
import { useScope } from '../app/scope'
import { ButtonLink } from '../components/ButtonLink'
import { EmptyState } from '../components/EmptyState'
import { LoadProblem } from '../components/LoadProblem'
import { PageHeader } from '../components/PageHeader'
import { PageSkeleton } from '../components/PageSkeleton'
import { useLedger } from '../data/ledger'
import { useMarket } from '../data/market'
import { replayAccounts, valuate } from '../engine/holdings'
import { formatMoney, formatPercent } from '../lib/format'

export default function PortfolioPage() {
  return (
    <>
      <PageHeader title="Portfolio" description="What do I own and how is each position doing?" />
      <Holdings />
    </>
  )
}

const profitColor = (value: Decimal) => (value.isNegative() ? 'text-loss' : 'text-profit')

function Holdings() {
  const { portfolioId, currency } = useScope()
  const ledger = useLedger(portfolioId)
  const market = useMarket(ledger.data?.transactions)

  if (ledger.isError || market.isError) {
    const retry = () => {
      ledger.refetch()
      void market.refetch()
    }
    return <LoadProblem message="Your holdings could not be loaded." onRetry={retry} />
  }
  if (!ledger.data || !market.data) return <PageSkeleton />
  if (ledger.data.transactions.length === 0) {
    return (
      <EmptyState
        icon={PieChart}
        message="No holdings yet. They are worked out from your transactions."
        action={<ButtonLink to="/transactions">Open Transactions</ButtonLink>}
      />
    )
  }

  const { prices, usdIls, asOf } = market.data
  const replayed = replayAccounts(ledger.data.transactions)
  const { cash } = replayed
  const valuation = valuate(replayed, prices, usdIls)
  const money = (usd: Decimal, showPlus = false) =>
    formatMoney(currency === 'ILS' ? usd.times(usdIls) : usd, currency, showPlus)
  const isOverspent = cash.USD.isNegative() || cash.ILS.isNegative()
  const summary = [
    { label: 'Net liquidity', value: money(valuation.netLiquidity) },
    { label: 'Invested', value: money(valuation.invested) },
    { label: 'Cash', value: money(valuation.cash) },
    { label: 'Unrealized P&L', value: money(valuation.profit, true), color: profitColor(valuation.profit) },
  ]

  return (
    <>
      <p className="mb-4 text-secondary">
        {ledger.isTest ? 'Invented data for testing and diagnostics.' : 'Your transactions, valued at mock prices.'}
        {asOf && ` Prices as of ${new Date(asOf).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}.`}
      </p>
      {isOverspent && (
        <p role="status" className="mb-4 rounded-control border border-warning bg-warning/10 px-3 py-2.5">
          Cash is below zero. A deposit or a currency conversion may be missing from your transactions.
        </p>
      )}
      <dl className="mb-6 grid grid-cols-4 gap-4">
        {summary.map(({ label, value, color }) => (
          <div key={label} className="rounded-card border border-line bg-card px-5 py-4">
            <dt className="text-secondary">{label}</dt>
            <dd className={`mt-1 font-mono text-xl ${color ?? ''}`}>{value}</dd>
          </div>
        ))}
      </dl>
      {valuation.holdings.length > 0 && <div className="rounded-card border border-line bg-card">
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
      </div>}
    </>
  )
}
