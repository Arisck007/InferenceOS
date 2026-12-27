import { Check } from 'lucide-react'
import { ButtonLink } from './ButtonLink'

const steps = [
  { title: 'Create a portfolio', text: 'Group your broker accounts by strategy.', to: '/settings', action: 'Open Settings' },
  { title: 'Add a broker account', text: 'Choose the account currency, USD or ILS.', to: '/settings', action: 'Open Settings' },
  { title: 'Record your first deposit', text: 'Deposits never count as profit.', to: '/transactions', action: 'Open Transactions' },
  { title: 'Add your first trade', text: 'Holdings and cash come from your transactions.', to: '/transactions', action: 'Open Transactions' },
]

/** The first steps, each ticked once it is done. */
export function GetStarted({ done }: { done: boolean[] }) {
  return (
    <section aria-labelledby="get-started" className="mb-6 rounded-card border border-line bg-card">
      <h2 id="get-started" className="border-b border-line px-6 py-4 font-heading text-lg font-medium">
        Get started
      </h2>
      <ol>
        {steps.map((step, index) => (
          <li key={step.title} className="flex items-center gap-4 border-b border-line px-6 py-4 last:border-0">
            <span aria-hidden className="flex h-8 w-8 items-center justify-center rounded-full bg-canvas font-mono text-secondary">
              {done[index] ? <Check size={16} /> : index + 1}
            </span>
            <div className="flex-1">
              <h3 className="font-semibold">{step.title}</h3>
              <p className="text-secondary">{step.text}</p>
            </div>
            {done[index] ? <span className="text-secondary">Done</span> : <ButtonLink to={step.to}>{step.action}</ButtonLink>}
          </li>
        ))}
      </ol>
    </section>
  )
}
