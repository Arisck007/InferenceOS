import { z } from 'zod'

export const MIN_PASSWORD_LENGTH = 8

/** Lets React Hook Form check a field with a Zod schema: true, or the message to show. */
function check(schema: z.ZodType) {
  return (value: string): true | string => {
    const result = schema.safeParse(value)
    return result.success || (result.error.issues[0]?.message ?? 'Check this field.')
  }
}

export const rules = {
  name: {
    setValueAs: (value: string) => value.trim(),
    validate: check(z.string().min(2, 'Name too short').max(60, 'Name too long')),
  },
  email: { setValueAs: (value: string) => value.trim(), validate: check(z.email('Enter an email address, for example name@example.com.')) },
  existingPassword: { validate: check(z.string().min(1, 'Enter your password.')) },
  newPassword: { validate: check(z.string().min(MIN_PASSWORD_LENGTH, `Use at least ${MIN_PASSWORD_LENGTH} characters.`)) },
}
