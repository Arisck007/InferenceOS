import { forwardRef, useId, type SelectHTMLAttributes } from 'react'

interface SelectFieldProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id'> {
  label: string
}

export const SelectField = forwardRef<HTMLSelectElement, SelectFieldProps>(function SelectField(
  { label, children, ...select },
  ref,
) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-semibold">
        {label}
      </label>
      <select {...select} ref={ref} id={id} className="h-[42px] w-full rounded-card border border-line bg-canvas px-3">
        {children}
      </select>
    </div>
  )
})
