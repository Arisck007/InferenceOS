import { Pencil, Trash2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { rules } from '../auth/fields'
import { usePortfolioChange } from '../data/portfolios'
import { FormProblem, TextField } from './form'

interface EditableItemProps {
  /** What the item is, for labels: "portfolio" or "account". */
  kind: string
  name: string
  /** Says exactly what a delete removes. */
  deleteWarning: string
  onRename: (name: string) => Promise<void>
  onDelete: () => Promise<void>
  children: ReactNode
}

const button = 'rounded-control border border-line px-4 py-2 font-semibold hover:bg-hover disabled:opacity-60'
const iconButton = 'rounded-control p-2 text-secondary hover:bg-hover hover:text-primary'

/** One row that can be renamed in place, or deleted after a confirmation. */
export function EditableItem({ kind, name, deleteWarning, onRename, onDelete, children }: EditableItemProps) {
  const [mode, setMode] = useState<'view' | 'rename' | 'delete'>('view')
  const change = usePortfolioChange()
  const { register, handleSubmit, reset, formState } = useForm({ defaultValues: { name } })
  const problem = <FormProblem>{change.error?.message ?? null}</FormProblem>

  function open(next: typeof mode) {
    change.reset()
    reset({ name })
    setMode(next)
  }

  const cancel = (
    <button type="button" className={button} onClick={() => open('view')}>
      Cancel
    </button>
  )

  if (mode === 'rename') {
    const submit = handleSubmit((values) =>
      change.mutate(() => onRename(values.name), { onSuccess: () => setMode('view') }),
    )
    return (
      <form noValidate onSubmit={submit} className="space-y-3">
        {problem}
        <TextField label={`New ${kind} name`} autoFocus error={formState.errors.name?.message} {...register('name', rules.name)} />
        <div className="flex gap-3">
          <button type="submit" disabled={change.isPending} className={button}>
            Save name
          </button>
          {cancel}
        </div>
      </form>
    )
  }

  if (mode === 'delete') {
    return (
      <div role="group" aria-label={`Delete ${name}`} className="space-y-3">
        {problem}
        <p>
          Delete <strong>{name}</strong>? {deleteWarning} This cannot be undone.
        </p>
        <div className="flex gap-3">
          <button
            type="button"
            disabled={change.isPending}
            onClick={() => change.mutate(onDelete)}
            className="rounded-control border border-loss px-4 py-2 font-semibold hover:bg-loss/10 disabled:opacity-60"
          >
            Delete {kind}
          </button>
          {cancel}
        </div>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-2">
      <div className="min-w-0 flex-1 break-words">{children}</div>
      <button type="button" aria-label={`Rename ${name}`} title="Rename" className={iconButton} onClick={() => open('rename')}>
        <Pencil size={16} aria-hidden />
      </button>
      <button type="button" aria-label={`Delete ${name}`} title="Delete" className={iconButton} onClick={() => open('delete')}>
        <Trash2 size={16} aria-hidden />
      </button>
    </div>
  )
}
