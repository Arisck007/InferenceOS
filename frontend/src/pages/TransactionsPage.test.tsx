import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { App } from '../app/App'
import { saveTransaction } from '../data/api'
import type { Transaction } from '../engine/holdings'
import { fakeAuth } from '../test/fakeAuth'

const base = { accountId: 'main', currency: 'USD' as const }
const deposit: Transaction = { ...base, id: 'd', date: '2026-01-05', type: 'DEPOSIT', amount: '10000.00' }
const buy: Transaction = { ...base, id: 'b', date: '2026-01-06', type: 'BUY', symbol: 'ADBE', shares: 10, price: '250.00', fees: '1.00' }
const sell: Transaction = { ...base, id: 's', date: '2026-02-06', type: 'SELL', symbol: 'ADBE', shares: 4, price: '300.00', fees: '1.00' }

async function open(...saved: Transaction[]) {
  for (const entry of saved) await saveTransaction(entry)
  render(
    <MemoryRouter initialEntries={['/transactions']}>
      <App authClient={fakeAuth({ signedIn: true })} />
    </MemoryRouter>,
  )
  await userEvent.selectOptions(await screen.findByLabelText('Portfolio'), await screen.findByRole('option', { name: 'Long-term' }))
}

const click = async (name: string) => userEvent.click(await screen.findByRole('button', { name }))

async function fillIn(fields: Record<string, string>) {
  for (const [label, value] of Object.entries(fields)) {
    const field = screen.getByLabelText(label)
    if (field instanceof HTMLSelectElement) await userEvent.selectOptions(field, value)
    else {
      await userEvent.clear(field)
      await userEvent.type(field, value)
    }
  }
}

describe('Transactions', () => {
  it('records a purchase, and the Portfolio screen works out the holding', async () => {
    await open(deposit)
    await click('Add transaction')
    await screen.findByRole('option', { name: /Adobe/ })
    await fillIn({ 'Company or fund': 'ADBE', Shares: '10', 'Price ($)': '250', 'Fees ($)': '1' })
    // 10 × 250 + 1 = 2,501; 10,000 − 2,501 = 7,499
    expect(screen.getByText(/Cash change/, { selector: 'p' })).toHaveTextContent('Cash change −$2,501.00 · cash after $7,499.00')
    await click('Save transaction')
    expect(await screen.findByText('Transaction saved')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('link', { name: 'Portfolio' }))
    // Worth 10 × 270 = 2,700 against a cost of 2,501; 2,700 of 10,199 in total is 26.47%
    expect(await screen.findByRole('row', { name: /ADBE/ })).toHaveTextContent('ADBE10$250.10$270.00$2,700.00+$199.00 (+7.96%)26.47%')
  })

  it('warns about missing cash but refuses to sell shares that are not held', async () => {
    await open(deposit, buy)
    await click('Add transaction')
    await screen.findByRole('option', { name: /Adobe/ })
    await fillIn({ 'Company or fund': 'ADBE', Shares: '100', 'Price ($)': '250' })
    expect(screen.getByText(/below zero/)).toBeInTheDocument()

    await fillIn({ Type: 'SELL', Shares: '11' })
    await click('Save transaction')
    expect(await screen.findByRole('alert')).toHaveTextContent('Cannot sell more ADBE shares than are held')
  })

  it('takes 25% tax from a dividend unless another amount is entered', async () => {
    await open(deposit, buy)
    await click('Add transaction')
    await fillIn({ Type: 'DIVIDEND' })
    await fillIn({ 'Amount before tax ($)': '41.50' })
    // 25% of 41.50 is 10.375, rounded to 10.38; 41.50 − 10.38 = 31.12
    expect(screen.getByText(/Cash change/, { selector: 'p' })).toHaveTextContent('+$31.12')
    await fillIn({ 'Tax withheld ($)': '6.23' })
    expect(screen.getByText(/Cash change/, { selector: 'p' })).toHaveTextContent('+$35.27')
  })

  it('edits a transaction', async () => {
    await open(deposit)
    await click('Edit Deposit of 2026-01-05')
    expect(screen.getByLabelText('Amount')).toHaveValue('10000')
    await fillIn({ Amount: '12000' })
    await click('Save transaction')
    expect(await screen.findByRole('row', { name: /Deposit/ })).toHaveTextContent('+$12,000.00')
    expect(screen.getAllByRole('row')).toHaveLength(2) // the header and one transaction
  })

  it('deletes after confirming, but not a purchase that a later sale needs', async () => {
    await open(deposit, buy, sell)
    await click('Delete Buy of 2026-01-06')
    expect(await screen.findByRole('alert')).toHaveTextContent('Cannot sell more ADBE')
    expect(screen.getByRole('button', { name: 'Delete' })).toBeDisabled()
    await click('Cancel')

    await click('Delete Sell of 2026-02-06')
    await click('Delete')
    expect(await screen.findByText('Transaction deleted')).toBeInTheDocument()
    expect(within(screen.getByRole('table')).queryByText('Sell')).not.toBeInTheDocument()
  })

  it('shows the test portfolio without a way to change it', async () => {
    await open()
    await userEvent.selectOptions(screen.getByLabelText('Portfolio'), 'Test portfolio ($100K)')
    expect(await screen.findByText(/It cannot be changed/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Add transaction' })).not.toBeInTheDocument()
  })
})
