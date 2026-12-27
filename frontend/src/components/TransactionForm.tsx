import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { saveTransaction, type Account } from '../data/api'
import { useInstruments } from '../data/market'
import { useChange } from '../data/portfolios'
import { withTransaction, type Transaction } from '../engine/holdings'
import { formatMoney } from '../lib/format'
import { cashAfter, cashEffect, ledgerProblem, toEntry, toValues, typeLabels, type TransactionValues } from '../lib/transactions'
import { FormProblem, SubmitButton, TextField } from './form'
import { SelectField } from './SelectField'

const today = () => new Date().toLocaleDateString('en-CA')

/** A positive number with up to `decimals` places, as text. */
const number = (decimals: number, { optional = false } = {}) => ({
  setValueAs: (value: string) => value.trim(),
  validate: (value: string) => {
    if (optional && value === '') return true
    const isNumber = new RegExp(decimals > 0 ? `^\\d{1,12}(\\.\\d{1,${decimals}})?$` : '^\\d{1,12}$').test(value)
    if (!isNumber) return `Enter a number${decimals > 0 ? ` with up to ${decimals} decimals` : ' of whole shares'}.`
    return optional || Number(value) > 0 || 'Enter more than zero.'
  },
})

interface TransactionFormProps {
  accounts: Account[]
  transactions: Transaction[]
  /** The transaction being edited, if any. */
  saved?: Transaction | undefined
  onDone: (message: string | null) => void
}

export function TransactionForm({ accounts, transactions, saved, onDone }: TransactionFormProps) {
  const instruments = useInstruments()
  const change = useChange()
  const [problem, setProblem] = useState<string | null>(null)
  const { register, handleSubmit, watch, setValue, formState } = useForm<TransactionValues>({
    defaultValues: saved
      ? toValues(saved)
      : {
          type: 'BUY', accountId: accounts[0]?.id ?? '', date: today(), currency: accounts[0]?.currency ?? 'USD',
          symbol: '', shares: '', price: '', fees: '', amount: '', tax: '', received: '', notes: '',
        },
  })
  const { errors } = formState
  const values = watch()
  const { type } = values
  const isTrade = type === 'BUY' || type === 'SELL'
  const hasSymbol = isTrade || type === 'DIVIDEND'

  const submit = handleSubmit((submitted) => {
    const entry = toEntry(submitted, saved?.id ?? '')
    const failure = ledgerProblem(withTransaction(transactions, entry))
    setProblem(failure)
    if (!failure) change.mutate(() => saveTransaction(entry), { onSuccess: () => onDone('Transaction saved') })
  })

  return (
    <form noValidate onSubmit={submit} aria-label={saved ? 'Edit transaction' : 'New transaction'} className="mb-6 space-y-5 rounded-card border border-line bg-card p-6">
      <h2 className="font-heading text-lg font-medium">{saved ? 'Edit transaction' : 'New transaction'}</h2>
      <FormProblem>{problem ?? change.error?.message ?? null}</FormProblem>
      <div className="grid grid-cols-3 gap-5">
        <SelectField label="Type" {...register('type')}>
          {Object.entries(typeLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </SelectField>
        <SelectField
          label="Account"
          {...register('accountId', {
            onChange: (event: { target: { value: string } }) =>
              setValue('currency', accounts.find(({ id }) => id === event.target.value)?.currency ?? 'USD'),
          })}
        >
          {accounts.map(({ id, name, currency }) => (
            <option key={id} value={id}>
              {name} ({currency})
            </option>
          ))}
        </SelectField>
        <TextField
          label="Date"
          type="date"
          max={today()}
          error={errors.date?.message}
          {...register('date', { validate: (date) => (date !== '' && date <= today()) || 'Choose today or an earlier date.' })}
        />
        {hasSymbol && (
          <div>
            <SelectField key={instruments.data ? 'ready' : 'loading'} label="Company or fund" {...register('symbol', { validate: (symbol) => symbol !== '' || 'Choose a company or fund.' })}>
              <option value="">Choose…</option>
              {instruments.data?.map(({ symbol, name }) => (
                <option key={symbol} value={symbol}>
                  {symbol} · {name}
                </option>
              ))}
            </SelectField>
            {(errors.symbol || instruments.isError) && (
              <p role="alert" className="mt-1.5">{errors.symbol?.message ?? 'The company list could not be loaded.'}</p>
            )}
          </div>
        )}
        {isTrade && (
          <>
            <TextField label="Shares" inputMode="numeric" error={errors.shares?.message} {...register('shares', number(0))} />
            <TextField label="Price ($)" inputMode="decimal" error={errors.price?.message} {...register('price', number(4))} />
            <TextField label="Fees ($)" inputMode="decimal" hint="Leave empty for none." error={errors.fees?.message} {...register('fees', number(2, { optional: true }))} />
          </>
        )}
        {!hasSymbol && (
          <SelectField label={type === 'FX_CONVERSION' ? 'From currency' : 'Currency'} {...register('currency')}>
            <option value="USD">USD</option>
            <option value="ILS">ILS</option>
          </SelectField>
        )}
        {!isTrade && (
          <TextField
            label={type === 'DIVIDEND' ? 'Amount before tax ($)' : type === 'FX_CONVERSION' ? 'Amount paid' : 'Amount'}
            inputMode="decimal"
            error={errors.amount?.message}
            {...register('amount', number(2))}
          />
        )}
        {type === 'DIVIDEND' && (
          <TextField
            label="Tax withheld ($)"
            inputMode="decimal"
            hint="Leave empty for 25%."
            error={errors.tax?.message}
            {...register('tax', {
              ...number(2, { optional: true }),
              validate: (tax, { amount }) => {
                const valid = number(2, { optional: true }).validate(tax)
                return valid !== true ? valid : Number(tax) <= Number(amount) || 'The tax cannot be more than the dividend.'
              },
            })}
          />
        )}
        {type === 'FX_CONVERSION' && (
          <TextField
            label={`Amount received (${values.currency === 'USD' ? 'ILS' : 'USD'})`}
            inputMode="decimal"
            hint="After the fee."
            error={errors.received?.message}
            {...register('received', number(2))}
          />
        )}
      </div>
      <TextField label="Notes" maxLength={500} hint="For example: Averaged down, tax-loss harvest." {...register('notes')} />
      <Preview values={values} transactions={transactions} id={saved?.id ?? ''} />
      <div className="flex gap-3">
        <div className="w-48">
          <SubmitButton isBusy={change.isPending}>Save transaction</SubmitButton>
        </div>
        <button type="button" onClick={() => onDone(null)} className="rounded-control border border-line px-4 font-semibold hover:bg-hover">
          Cancel
        </button>
      </div>
    </form>
  )
}

/** The effect on cash, shown while typing. */
function Preview({ values, transactions, id }: { values: TransactionValues; transactions: Transaction[]; id: string }) {
  let entry: Transaction
  let effects: ReturnType<typeof cashEffect>
  try {
    entry = toEntry(values, id)
    effects = cashEffect(entry)
  } catch {
    return null // The numbers are not complete yet.
  }
  const cash = cashAfter(transactions, entry)

  return (
    <div role="status" className="space-y-1 rounded-control bg-canvas px-4 py-3">
      {effects.map(([currency, amount]) => (
        <p key={currency}>
          Cash change <span className="font-mono">{formatMoney(amount, currency, true)}</span>
          {cash && (
            <>
              {' '}· cash after <span className="font-mono">{formatMoney(cash[currency], currency)}</span>
              {cash[currency].isNegative() && ' (below zero: is a deposit or conversion missing?)'}
            </>
          )}
        </p>
      ))}
    </div>
  )
}
