import { render, screen, waitFor, within } from '@testing-library/react'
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
    expect(await within(retirement).findByRole('listitem')).toHaveTextContent('Pension ILS')
    expect(within(screen.getByRole('region', { name: 'Long-term' })).queryByText('Pension')).not.toBeInTheDocument()
  })

  it('renames a portfolio, also in the top bar', async () => {
    openSettings()
    const card = await screen.findByRole('region', { name: 'Retirement' })
    await click('Rename Retirement', card)
    const name = within(card).getByLabelText('New portfolio name')
    expect(name).toHaveValue('Retirement')
    await userEvent.clear(name)
    await userEvent.type(name, 'Pension')
    await click('Save name', card)
    expect(await screen.findByRole('region', { name: 'Pension' })).toBeInTheDocument()
    expect(within(screen.getByLabelText('Portfolio')).queryByRole('option', { name: 'Retirement' })).not.toBeInTheDocument()
  })

  it('deletes the selected portfolio only after confirming, then shows the Total view', async () => {
    openSettings()
    const card = await screen.findByRole('region', { name: 'Long-term' })
    await userEvent.selectOptions(screen.getByLabelText('Portfolio'), 'Long-term')
    await click('Delete Long-term', card)
    expect(within(card).getByText(/Its accounts and all their transactions are deleted too/)).toBeInTheDocument()
    await click('Cancel', card)
    await click('Delete Long-term', card)
    await click('Delete portfolio', card)
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Long-term' })).not.toBeInTheDocument())
    expect(screen.getByRole('region', { name: 'Retirement' })).toBeInTheDocument()
    expect(screen.getByLabelText('Portfolio')).toHaveDisplayValue('Total (All)')
  })

  it('deletes one account and keeps its portfolio', async () => {
    openSettings()
    const card = await screen.findByRole('region', { name: 'Long-term' })
    await click('Delete Main account', card)
    await click('Delete account', card)
    expect(await within(card).findByText('No accounts yet.')).toBeInTheDocument()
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
