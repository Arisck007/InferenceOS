import { useForm } from 'react-hook-form'
import { rules } from '../auth/fields'
import { ALL_PORTFOLIOS, useScope, type Currency } from '../app/scope'
import { EditableItem } from '../components/EditableItem'
import { FormProblem, SubmitButton, TextField } from '../components/form'
import { PageHeader } from '../components/PageHeader'
import { PageSkeleton } from '../components/PageSkeleton'
import { deleteAccount, deletePortfolio, rename, type Portfolio } from '../data/api'
import { useCreateAccount, useCreatePortfolio, usePortfolios } from '../data/portfolios'

export default function SettingsPage() {
  const { data: portfolios, isPending, isError, refetch } = usePortfolios()

  return (
    <>
      <PageHeader title="Settings" description="Your portfolios and the broker accounts inside them." />
      <div className="max-w-3xl space-y-6">
        {isPending && <PageSkeleton />}
        {isError && (
          <div>
            <FormProblem>Your portfolios could not be loaded.</FormProblem>
            <button type="button" onClick={() => refetch()} className="mt-3 rounded-control border border-line px-4 py-2 font-semibold hover:bg-hover">
              Try again
            </button>
          </div>
        )}
        {portfolios?.map((portfolio) => <PortfolioCard key={portfolio.id} portfolio={portfolio} />)}
        {portfolios && <NewPortfolio isFirst={portfolios.length === 0} />}
      </div>
    </>
  )
}

const card = 'rounded-card border border-line bg-card p-6'

function NewPortfolio({ isFirst }: { isFirst: boolean }) {
  const create = useCreatePortfolio()
  const { register, handleSubmit, reset, formState } = useForm({ defaultValues: { name: '' } })
  const submit = handleSubmit((values) => create.mutate(values, { onSuccess: () => reset() }))

  return (
    <section aria-labelledby="new-portfolio" className={card}>
      <h2 id="new-portfolio" className="mb-4 font-heading text-lg font-medium">
        {isFirst ? 'Create your first portfolio' : 'New portfolio'}
      </h2>
      <form noValidate onSubmit={submit} className="space-y-4">
        <FormProblem>{create.error?.message ?? null}</FormProblem>
        <TextField
          label="Portfolio name"
          hint="For example Long-term or Retirement."
          error={formState.errors.name?.message}
          {...register('name', rules.name)}
        />
        <div className="w-48">
          <SubmitButton isBusy={create.isPending}>Create portfolio</SubmitButton>
        </div>
        {create.isSuccess && <p role="status">Portfolio created</p>}
      </form>
    </section>
  )
}

function PortfolioCard({ portfolio }: { portfolio: Portfolio }) {
  const { portfolioId, setPortfolioId } = useScope()
  const create = useCreateAccount(portfolio.id)
  const { register, handleSubmit, reset, formState } = useForm({
    defaultValues: { name: '', currency: 'USD' as Currency },
  })
  const submit = handleSubmit((values) => create.mutate(values, { onSuccess: () => reset() }))

  async function remove() {
    await deletePortfolio(portfolio.id)
    if (portfolioId === portfolio.id) setPortfolioId(ALL_PORTFOLIOS)
  }

  return (
    <section aria-label={portfolio.name} className={card}>
      <EditableItem
        kind="portfolio"
        name={portfolio.name}
        deleteWarning="Its accounts and all their transactions are deleted too."
        onRename={(name) => rename('portfolios', portfolio.id, name)}
        onDelete={remove}
      >
        <h2 className="font-heading text-lg font-medium">{portfolio.name}</h2>
      </EditableItem>
      {portfolio.accounts.length === 0 ? (
        <p className="mt-2 text-secondary">No accounts yet.</p>
      ) : (
        <ul className="mt-3 divide-y divide-line">
          {portfolio.accounts.map((account) => (
            <li key={account.id} className="py-2">
              <EditableItem
                kind="account"
                name={account.name}
                deleteWarning="All its transactions are deleted too; the portfolio stays."
                onRename={(name) => rename('accounts', account.id, name)}
                onDelete={() => deleteAccount(account.id)}
              >
                {account.name} <span className="ml-2 font-mono text-secondary">{account.currency}</span>
              </EditableItem>
            </li>
          ))}
        </ul>
      )}
      <form noValidate onSubmit={submit} className="mt-5 space-y-4 border-t border-line pt-5">
        <FormProblem>{create.error?.message ?? null}</FormProblem>
        <div className="flex items-start gap-4">
          <div className="flex-1">
            <TextField label="Account name" error={formState.errors.name?.message} {...register('name', rules.name)} />
          </div>
          <label className="font-semibold">
            Currency
            <select {...register('currency')} className="mt-1.5 block h-[42px] rounded-card border border-line bg-canvas px-3 font-mono font-normal">
              <option>USD</option>
              <option>ILS</option>
            </select>
          </label>
        </div>
        <div className="w-48">
          <SubmitButton isBusy={create.isPending}>Add account</SubmitButton>
        </div>
        {create.isSuccess && <p role="status">Account created</p>}
      </form>
    </section>
  )
}
