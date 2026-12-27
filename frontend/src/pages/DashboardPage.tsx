import { Decimal } from 'decimal.js'
import { lazy, Suspense, useMemo } from 'react'
import { useScope } from '../app/scope'
import { CashWarning } from '../components/CashWarning'
import { GetStarted } from '../components/GetStarted'
import { LoadProblem } from '../components/LoadProblem'
import { PageHeader } from '../components/PageHeader'
import { PageSkeleton } from '../components/PageSkeleton'
import { useLedger, type PortfolioLedger } from '../data/ledger'
import { useHistory, useMarket, type Market } from '../data/market'
import { usePortfolios } from '../data/portfolios'
import { replayAccounts, valuate } from '../engine/holdings'
import { dayMoves, inRange, performance, type MarketDay } from '../engine/performance'
import { formatDate, formatMoney, formatPercent, profitColor } from '../lib/format'

// The chart library is large, so the figures appear first.
const PerformanceChart = lazy(() => import('../components/PerformanceChart'))

export default function DashboardPage() {
  return (
    <>
      <PageHeader title="Dashboard" description="Where do I stand right now?" />
      <Overview />
    </>
  )
}

function Overview() {
  const { portfolioId } = useScope()
  const portfolios = usePortfolios()
  const ledger = useLedger(portfolioId)
  const market = useMarket(ledger.data?.transactions)
  const history = useHistory(ledger.data?.transactions)

  if (ledger.isError || market.isError || history.isError) {
    const retry = () => {
      ledger.refetch()
      void market.refetch()
      void history.refetch()
    }
    return <LoadProblem message="Your figures could not be loaded." onRetry={retry} />
  }
  if (!ledger.data) return <PageSkeleton />

  const { accounts, transactions } = ledger.data
  const has = (type: string) => transactions.some((entry) => entry.type === type)
  const checklist = !ledger.isTest && !has('BUY') && (
    <GetStarted done={[(portfolios.data?.length ?? 0) > 0, accounts.length > 0, has('DEPOSIT'), false]} />
  )
  if (transactions.length === 0) return checklist
  if (!market.data || !history.data) return <PageSkeleton />

  return (
    <>
      {checklist}
      <Figures ledger={ledger.data} market={market.data} history={history.data} isTest={ledger.isTest} />
    </>
  )
}

interface FiguresProps {
  ledger: PortfolioLedger
  market: Market
  history: MarketDay[]
  isTest: boolean
}

function Figures({ ledger: { transactions }, market, history, isTest }: FiguresProps) {
  const { currency } = useScope()
  const { prices, usdIls, quotes, asOf, isOpen } = market

  const { cash, valuation, moves } = useMemo(() => {
    const replayed = replayAccounts(transactions)
    const byImpact = dayMoves(transactions, quotes).sort((a, b) => b.profit.comparedTo(a.profit))
    return { cash: replayed.cash, valuation: valuate(replayed, prices, usdIls), moves: byImpact }
  }, [transactions, prices, usdIls, quotes])

  const points = useMemo(() => {
    // The last point is now: current prices, and every transaction up to today.
    const today = new Date().toLocaleDateString('en-CA')
    const lastClose = history.at(-1)?.date ?? today
    const now = { date: today > lastClose ? today : lastClose, usdIls, prices }
    return performance(transactions, [...history.filter(({ date }) => date < now.date), now], currency)
  }, [transactions, history, prices, usdIls, currency])

  const money = (usd: Decimal, showPlus = false) =>
    formatMoney(currency === 'ILS' ? usd.times(usdIls) : usd, currency, showPlus)
  const day = moves.reduce((total, { profit }) => total.plus(profit), new Decimal(0))
  const total = inRange(points, 'ALL').returnPercent
  const session = quotes[0] && (isOpen ? 'Live, since the previous close' : `Session of ${formatDate(quotes[0].sessionDate)}`)
  const tiles = [
    { label: 'Net liquidity', value: money(valuation.netLiquidity), note: 'Cash plus holdings' },
    { label: 'Day P&L', value: money(day, true), color: profitColor(day), note: session ?? 'No holdings yet' },
    { label: 'Return (TWR)', value: formatPercent(total, true), color: profitColor(total), note: 'Deposits and withdrawals do not count' },
    { label: 'Unrealized P&L', value: money(valuation.profit, true), color: profitColor(valuation.profit), note: 'Open holdings against their cost' },
    { label: 'Invested', value: money(valuation.invested), note: `${valuation.holdings.length} holdings` },
    { label: 'Cash', value: money(valuation.cash), note: 'Available in your accounts' },
  ]
  const movers = [
    { title: 'Top gainers', rows: moves.filter(({ profit }) => profit.greaterThan(0)).slice(0, 5), empty: 'No holding gained.' },
    { title: 'Top losers', rows: moves.filter(({ profit }) => profit.lessThan(0)).slice(-5).reverse(), empty: 'No holding lost.' },
  ]
  const changes = new Map(quotes.map(({ symbol, changePercent }) => [symbol, new Decimal(changePercent)]))

  return (
    <>
      <p className="mb-4 text-secondary">
        {isTest ? 'Invented data for testing and diagnostics.' : 'Your transactions, valued at mock prices.'}
        {asOf && ` Prices as of ${new Date(asOf).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}.`}
      </p>
      <CashWarning cash={cash} />
      <dl className="mb-6 grid grid-cols-3 gap-4">
        {tiles.map(({ label, value, color, note }) => (
          <div key={label} className="rounded-card border border-line bg-card px-5 py-4">
            <dt className="text-secondary">{label}</dt>
            <dd className={`mt-1 font-mono text-2xl ${color ?? ''}`}>{value}</dd>
            <dd className="mt-1 text-xs text-secondary">{note}</dd>
          </div>
        ))}
      </dl>
      <Suspense fallback={<div className="mb-6 h-96 animate-pulse rounded-card bg-card" />}>
        <PerformanceChart points={points} currency={currency} />
      </Suspense>
      {moves.length > 0 && (
        <div className="grid grid-cols-2 gap-4">
          {movers.map(({ title, rows, empty }) => (
            <section key={title} aria-label={title} className="rounded-card border border-line bg-card p-5">
              <h2 className="font-heading text-lg font-medium">{title}</h2>
              <p className="mb-3 text-xs text-secondary">By effect on your portfolio since the previous close</p>
              {rows.length === 0 && <p className="text-secondary">{empty}</p>}
              <ul>
                {rows.map(({ symbol, profit }) => (
                  <li key={symbol} className="flex justify-between border-b border-line py-2.5 font-mono last:border-0">
                    <span className="font-semibold">{symbol}</span>
                    <span className={profitColor(profit)}>
                      {money(profit, true)} ({formatPercent(changes.get(symbol) ?? new Decimal(0), true)})
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </>
  )
}
