import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { App } from '../app/App'
import { EMAIL, fakeAuth, PASSWORD } from '../test/fakeAuth'

function renderAt(path: string, client = fakeAuth()) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <App authClient={client} />
    </MemoryRouter>,
  )
  return client
}

const title = (name: string) => screen.findByRole('heading', { level: 1, name })
const click = (name: string) => userEvent.click(screen.getByRole('button', { name }))

async function fillIn(email: string, password: string) {
  await userEvent.type(await screen.findByLabelText('Email'), email)
  await userEvent.type(screen.getByLabelText('Password'), password)
}

describe('protected screens', () => {
  it.each(['/', '/orders', '/settings', '/unknown'])('sends a signed-out visitor from %s to sign in', async (path) => {
    renderAt(path)
    expect(await title('Sign in')).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Main' })).not.toBeInTheDocument()
  })

  it('shows neither the app nor the form until the session is known', () => {
    const client = fakeAuth()
    client.onAuthStateChange = () => ({ data: { subscription: { id: '1', callback() {}, unsubscribe() {} } } })
    renderAt('/', client)
    expect(screen.getByRole('status', { name: 'Loading' })).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Main' })).not.toBeInTheDocument()
  })

  it('skips the sign-in page when already signed in', async () => {
    renderAt('/sign-in', fakeAuth({ signedIn: true }))
    expect(await title('Dashboard')).toBeInTheDocument()
  })
})

describe('sign in and out', () => {
  it('opens the Dashboard, then returns to sign in after signing out', async () => {
    renderAt('/sign-in')
    await fillIn(EMAIL, PASSWORD)
    await click('Sign in')
    expect(await title('Dashboard')).toBeInTheDocument()
    expect(screen.getByText(EMAIL)).toBeInTheDocument()
    await click('Sign out')
    expect(await title('Sign in')).toBeInTheDocument()
  })

  it('explains a failed sign-in and keeps what was typed', async () => {
    renderAt('/sign-in')
    await fillIn(EMAIL, 'wrong')
    await click('Sign in')
    expect(await screen.findByRole('alert')).toHaveTextContent('Authentication failed')
    expect(screen.getByLabelText('Email')).toHaveValue(EMAIL)
    expect(screen.getByLabelText('Password')).toHaveValue('wrong')
  })

  it('checks the fields before asking the server', async () => {
    const client = fakeAuth()
    const signIn = vi.spyOn(client, 'signInWithPassword')
    renderAt('/sign-in', client)
    await userEvent.type(await screen.findByLabelText('Email'), 'daniel')
    await click('Sign in')
    expect(await screen.findByText('Enter your password.')).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toHaveAccessibleDescription(/Enter an email address/)
    expect(signIn).not.toHaveBeenCalled()
  })

  it('shows and hides the password', async () => {
    renderAt('/sign-in')
    await fillIn(EMAIL, PASSWORD)
    await click('Show password')
    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'text')
    await click('Hide password')
    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'password')
  })
})

describe('create an account', () => {
  it('asks for eight characters, then says to check the email', async () => {
    const client = fakeAuth()
    const signUp = vi.spyOn(client, 'signUp')
    renderAt('/create-account', client)
    await fillIn(EMAIL, '1234567')
    await click('Create account')
    expect(await screen.findByText('Use at least 8 characters.')).toBeInTheDocument()
    expect(signUp).not.toHaveBeenCalled()

    await userEvent.type(screen.getByLabelText('Password'), '8')
    await click('Create account')
    expect(await title('Check your email')).toBeInTheDocument()
    expect(signUp).toHaveBeenCalledWith(expect.objectContaining({ email: EMAIL, password: '12345678' }))
  })
})
