import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { App } from '../app/App'
import { fakeAuth } from '../test/fakeAuth'

function openSettings() {
  render(
    <MemoryRouter initialEntries={['/settings']}>
      <App authClient={fakeAuth({ signedIn: true })} />
    </MemoryRouter>,
  )
}

const click = (name: string, scope = screen.getByRole('main')) =>
  userEvent.click(within(scope).getByRole('button', { name }))

describe('Settings', () => {
  it('creates a portfolio and offers it in the top bar', async () => {
    openSettings()
    await userEvent.type(await screen.findByLabelText('Portfolio name'), '  Growth ')
    await click('Create portfolio')
    expect(await screen.findByRole('region', { name: 'Growth' })).toBeInTheDocument()
    expect(within(screen.getByLabelText('Portfolio')).getByRole('option', { name: 'Growth' })).toBeInTheDocument()
    expect(screen.getByText('Portfolio created')).toBeInTheDocument()
  })

  it('adds an account in shekels to one portfolio only', async () => {
    openSettings()
    const retirement = await screen.findByRole('region', { name: 'Retirement' })
    await userEvent.type(within(retirement).getByLabelText('Account name'), 'Pension')
    await userEvent.selectOptions(within(retirement).getByLabelText('Currency'), 'ILS')
    await click('Add account', retirement)
    expect(await within(retirement).findByRole('listitem')).toHaveTextContent('PensionILS')
    expect(within(screen.getByRole('region', { name: 'Long-term' })).queryByText('Pension')).not.toBeInTheDocument()
  })

  it('refuses a short name and explains a repeated one', async () => {
    openSettings()
    const name = await screen.findByLabelText('Portfolio name')
    await userEvent.type(name, ' A ')
    await click('Create portfolio')
    expect(await screen.findByText('Name too short')).toBeInTheDocument()

    await userEvent.clear(name)
    await userEvent.type(name, 'Retirement')
    await click('Create portfolio')
    expect(await screen.findByRole('alert')).toHaveTextContent('This name is already in use.')
    expect(name).toHaveValue('Retirement')
  })
})
