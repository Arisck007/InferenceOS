import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useAuth } from '../auth/context'
import { rules } from '../auth/fields'
import { CardTitle, FormProblem, SubmitButton, TextField, TextLink } from '../components/form'

export default function SignInPage() {
  const { signIn } = useAuth()
  const [problem, setProblem] = useState<string | null>(null)
  const { register, handleSubmit, formState } = useForm({ defaultValues: { email: '', password: '' } })
  const { errors, isSubmitting } = formState

  const submit = handleSubmit(async ({ email, password }) => {
    setProblem(null)
    setProblem(await signIn(email, password))
  })

  return (
    <>
      <CardTitle>Sign in</CardTitle>
      <form noValidate onSubmit={submit} className="space-y-5">
        <FormProblem>{problem}</FormProblem>
        <TextField label="Email" type="email" autoComplete="username" error={errors.email?.message} {...register('email', rules.email)} />
        <TextField
          label="Password"
          type="password"
          autoComplete="current-password"
          error={errors.password?.message}
          {...register('password', rules.existingPassword)}
        />
        <SubmitButton isBusy={isSubmitting}>Sign in</SubmitButton>
      </form>
      <p className="mt-6">
        New here? <TextLink to="/create-account">Create an account</TextLink>
      </p>
    </>
  )
}
