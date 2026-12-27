import type { Ledger } from '../engine/holdings'

export function CashWarning({ cash }: { cash: Ledger['cash'] }) {
  if (!cash.USD.isNegative() && !cash.ILS.isNegative()) return null
  return (
    <p role="status" className="mb-4 rounded-control border border-warning bg-warning/10 px-3 py-2.5">
      Cash is below zero. A deposit or a currency conversion may be missing from your transactions.
    </p>
  )
}
