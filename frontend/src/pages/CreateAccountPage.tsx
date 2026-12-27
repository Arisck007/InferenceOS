import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useAuth } from '../auth/context'
import { MIN_PASSWORD_LENGTH, rules } from '../auth/fields'
import { CardTitle, FormProblem, SubmitButton, TextField, TextLink } from '../components/form'

export default function CreateAccountPage() {
  const { createAccount } = useAuth()
  const [problem, setProblem] = useState<string | null>(null)
  const [sentTo, setSentTo] = useState<string | null>(null)
  const { register, handleSubmit, formState } = useForm({ defaultValues: { email: '', password: '' } })
  const { errors, isSubmitting } = formState

  const submit = handleSubmit(async ({ email, password }) => {
    setProblem(null)
    const failure = await createAccount(email, password)
    if (failure) setProblem(failure)
    else setSentTo(email)
  })

  // The same answer for a new and a known address, so nobody can test who has an account.
  if (sentTo) {
    return (
      <div role="status">
        <CardTitle>Check your email</CardTitle>
        <p className="mb-3 break-words">
          If <strong>{sentTo}</strong> is new here, we sent it a link that confirms your account.
        </p>
        <p className="mb-6 text-secondary">No email after a few minutes? Look in your spam folder, or sign in if you already have an account.</p>
        <TextLink to="/sign-in">Back to sign in</TextLink>
      </div>
    )
  }

  return (
    <>
      <CardTitle>Create an account</CardTitle>
      <form noValidate onSubmit={submit} className="space-y-5">
        <FormProblem>{problem}</FormProblem>
        <TextField label="Email" type="email" autoComplete="username" error={errors.email?.message} {...register('email', rules.email)} />
        <TextField
          label="Password"
          type="password"
          autoComplete="new-password"
          hint={`At least ${MIN_PASSWORD_LENGTH} characters.`}
          error={errors.password?.message}
          {...register('password', rules.newPassword)}
        />
        <p className="text-secondary">
          InferenceOS helps you plan and track your own investments. It is not investment advice, and it never places
          orders.
        </p>
        <SubmitButton isBusy={isSubmitting}>Create account</SubmitButton>
      </form>
      <p className="mt-6">
        Already have an account? <TextLink to="/sign-in">Sign in</TextLink>
      </p>
    </>
  )
}
