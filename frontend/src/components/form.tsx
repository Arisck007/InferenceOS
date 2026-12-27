import { CircleAlert, Eye, EyeOff, LoaderCircle } from 'lucide-react'
import { forwardRef, useId, useState, type InputHTMLAttributes, type ReactNode } from 'react'
import { Link } from 'react-router-dom'

interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  label: string
  error?: string | undefined
  hint?: string
}

/** A labeled input with its hint and error. Password fields can be shown and hidden. */
export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  { label, error, hint, type = 'text', ...input },
  ref,
) {
  const id = useId()
  const [isVisible, setIsVisible] = useState(false)
  const isPassword = type === 'password'
  const Icon = isVisible ? EyeOff : Eye
  const note = error ?? hint

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-semibold">
        {label}
      </label>
      <div className="relative">
        <input
          {...input}
          ref={ref}
          id={id}
          type={isPassword && isVisible ? 'text' : type}
          aria-invalid={error !== undefined}
          aria-describedby={note ? `${id}-note` : undefined}
          className={`h-[42px] w-full rounded-card border bg-canvas px-3.5 ${isPassword ? 'pr-12' : ''} ${
            error ? 'border-loss' : 'border-line'
          }`}
        />
        {isPassword && (
          <button
            type="button"
            aria-label={isVisible ? 'Hide password' : 'Show password'}
            onClick={() => setIsVisible(!isVisible)}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-control p-2 text-secondary hover:text-primary"
          >
            <Icon size={18} aria-hidden />
          </button>
        )}
      </div>
      {note && (
        <p id={`${id}-note`} className={`mt-1.5 flex items-center gap-1.5 ${error ? '' : 'text-secondary'}`}>
          {error && <CircleAlert size={16} aria-hidden className="shrink-0 text-loss" />}
          {note}
        </p>
      )}
    </div>
  )
})

/** A problem with the whole form, read out by screen readers when it appears. */
export function FormProblem({ children }: { children: string | null }) {
  if (!children) return null
  return (
    <p role="alert" className="flex items-start gap-2 rounded-control border border-loss bg-loss/10 px-3 py-2.5">
      <CircleAlert size={18} aria-hidden className="mt-px shrink-0 text-loss" />
      {children}
    </p>
  )
}

export function SubmitButton({ isBusy, children }: { isBusy: boolean; children: ReactNode }) {
  return (
    <button
      type="submit"
      disabled={isBusy}
      className="flex h-[42px] w-full items-center justify-center gap-2 rounded-control bg-brand-hover px-4 font-semibold text-white hover:bg-brand-hover/90 disabled:opacity-60"
    >
      {isBusy && <LoaderCircle size={18} aria-hidden className="animate-spin" />}
      {children}
    </button>
  )
}

export function TextLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="font-semibold text-primary underline decoration-brand decoration-2 underline-offset-4 hover:text-brand">
      {children}
    </Link>
  )
}

export function CardTitle({ children }: { children: ReactNode }) {
  return <h1 className="mb-6 font-heading text-xl font-semibold">{children}</h1>
}
