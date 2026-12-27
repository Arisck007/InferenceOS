import { ArrowLeftRight, Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useScope } from '../app/scope'
import { ButtonLink } from '../components/ButtonLink'
import { EmptyState } from '../components/EmptyState'
import { FormProblem } from '../components/form'
import { LoadProblem } from '../components/LoadProblem'
import { PageHeader } from '../components/PageHeader'
import { PageSkeleton } from '../components/PageSkeleton'
import { TransactionForm } from '../components/TransactionForm'
import { deleteTransaction } from '../data/api'
import { useLedger, type PortfolioLedger } from '../data/ledger'
import { useChange } from '../data/portfolios'
import type { Transaction } from '../engine/holdings'
import { formatMoney } from '../lib/format'
import { cashEffect, ledgerProblem, typeLabels } from '../lib/transactions'

export default function TransactionsPage() {
  const { portfolioId } = useScope()
  const ledger = useLedger(portfolioId)

  return (
    <>
      <PageHeader title="Transactions" description="What happened in my account, and when?" />
      {ledger.isError ? (
        <LoadProblem message="Your transactions could not be loaded." onRetry={ledger.refetch} />
      ) : !ledger.data ? (
        <PageSkeleton />
      ) : ledger.data.accounts.length === 0 ? (
        <EmptyState
          icon={ArrowLeftRight}
          message="Transactions belong to a broker account. Add one in Settings first."
          action={<ButtonLink to="/settings">Open Settings</ButtonLink>}
        />
      ) : (
        <LedgerView key={portfolioId} ledger={ledger.data} isReadOnly={ledger.isTest} />
      )}
    </>
  )
}

const iconButton = 'rounded-control p-2 text-secondary hover:bg-hover hover:text-primary'

function LedgerView({ ledger, isReadOnly }: { ledger: PortfolioLedger; isReadOnly: boolean }) {
  const { accounts, transactions } = ledger
  const [form, setForm] = useState<{ saved?: Transaction } | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const accountNames = new Map(accounts.map(({ id, name }) => [id, name]))

  function open(next: typeof form) {
    setMessage(null)
    setForm(next)
  }

  return (
    <>
      {isReadOnly ? (
        <p className="mb-4 text-secondary">Invented data for testing and diagnostics. It cannot be changed.</p>
      ) : form ? (
        <TransactionForm
          key={form.saved?.id ?? 'new'}
          accounts={accounts}
          transactions={transactions}
          saved={form.saved}
          onDone={(done) => {
            setForm(null)
            setMessage(done)
          }}
        />
      ) : (
        <button type="button" onClick={() => open({})} className="mb-6 h-[42px] rounded-control bg-brand-hover px-4 font-semibold text-white hover:bg-brand-hover/90">
          Add transaction
        </button>
      )}
      {message && <p role="status" className="mb-4">{message}</p>}
      {transactions.length === 0 ? (
        <EmptyState icon={ArrowLeftRight} message="No transactions yet. Start with your first deposit." />
      ) : (
        <div className="rounded-card border border-line bg-card">
          <table className="w-full text-left">
            <thead className="text-secondary">
              <tr className="border-b border-line [&>th]:px-5 [&>th]:py-3 [&>th]:font-semibold">
                <th scope="col">Date</th>
                <th scope="col">Type</th>
                <th scope="col">Details</th>
                <th scope="col">Account</th>
                <th scope="col" className="text-right">Cash change</th>
                {!isReadOnly && <th scope="col"><span className="sr-only">Actions</span></th>}
              </tr>
            </thead>
            <tbody>
              {[...transactions].reverse().map((entry) => (
                <Row
                  key={entry.id}
                  entry={entry}
                  accountName={accountNames.get(entry.accountId) ?? ''}
                  others={transactions.filter(({ id }) => id !== entry.id)}
                  isReadOnly={isReadOnly}
                  onEdit={() => open({ saved: entry })}
                  onDeleted={() => {
                    setForm(null)
                    setMessage('Transaction deleted')
                  }}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}

function details(entry: Transaction): string {
  if (entry.type === 'BUY' || entry.type === 'SELL') return `${entry.symbol} · ${entry.shares} × $${Number(entry.price).toFixed(2)}`
  return entry.type === 'DIVIDEND' ? entry.symbol : ''
}

interface RowProps {
  entry: Transaction
  accountName: string
  others: Transaction[]
  isReadOnly: boolean
  onEdit: () => void
  onDeleted: () => void
}

function Row({ entry, accountName, others, isReadOnly, onEdit, onDeleted }: RowProps) {
  const [isDeleting, setIsDeleting] = useState(false)
  const change = useChange()
  const label = `${typeLabels[entry.type]} of ${entry.date}`

  if (isDeleting) {
    // Removing a purchase can leave a later sale without shares.
    const problem = ledgerProblem(others)
    return (
      <tr className="border-b border-line last:border-0">
        <td colSpan={6} className="space-y-3 px-5 py-4">
          <FormProblem>{problem ?? change.error?.message ?? null}</FormProblem>
          <p>
            Delete transaction? This will permanently delete this transaction: {typeLabels[entry.type]} {details(entry)}
          </p>
          <div className="flex gap-3">
            <button
              type="button"
              disabled={problem !== null || change.isPending}
              onClick={() => change.mutate(() => deleteTransaction(entry.id), { onSuccess: onDeleted })}
              className="rounded-control border border-loss px-4 py-2 font-semibold hover:bg-loss/10 disabled:opacity-60"
            >
              Delete
            </button>
            <button type="button" onClick={() => setIsDeleting(false)} className="rounded-control border border-line px-4 py-2 font-semibold hover:bg-hover">
              Cancel
            </button>
          </div>
        </td>
      </tr>
    )
  }

  return (
    <tr className="border-b border-line last:border-0 [&>td]:px-5 [&>td]:py-3">
      <td className="whitespace-nowrap font-mono">{entry.date}</td>
      <td className="font-semibold">{typeLabels[entry.type]}</td>
      <td>
        <span className="font-mono">{details(entry)}</span>
        {entry.notes && <p className="break-words text-xs text-secondary">{entry.notes}</p>}
      </td>
      <td>{accountName}</td>
      <td className="whitespace-nowrap text-right font-mono">
        {cashEffect(entry).map(([currency, amount]) => (
          <p key={currency}>{formatMoney(amount, currency, true)}</p>
        ))}
      </td>
      {!isReadOnly && (
        <td className="whitespace-nowrap text-right">
          <button type="button" aria-label={`Edit ${label}`} title="Edit" className={iconButton} onClick={onEdit}>
            <Pencil size={16} aria-hidden />
          </button>
          <button type="button" aria-label={`Delete ${label}`} title="Delete" className={iconButton} onClick={() => setIsDeleting(true)}>
            <Trash2 size={16} aria-hidden />
          </button>
        </td>
      )}
    </tr>
  )
}
