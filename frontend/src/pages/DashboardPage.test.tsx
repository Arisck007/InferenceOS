import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { expect, it } from 'vitest'
import { App } from '../app/App'
import { saveTransaction } from '../data/api'
import { fakeAuth } from '../test/fakeAuth'

async function open(portfolio: string) {
  render(
    <MemoryRouter>
      <App authClient={fakeAuth({ signedIn: true })} />
    </MemoryRouter>,
  )
  await userEvent.selectOptions(await screen.findByLabelText('Portfolio'), await screen.findByRole('option', { name: portfolio }))
}

const tile = async (label: string) => (await screen.findByText(label, { selector: 'dt' })).nextElementSibling?.textContent

/** The chart is loaded after the figures. */
const chartLoad = { timeout: 4000 }

it('shows where the test portfolio stands, in dollars and shekels', async () => {
  await open('Test portfolio ($100K)')
  // Cash: 100,000 − 50,000 − 30,000. Holdings: 100 × 550 + 100 × 270.
  expect(await tile('Net liquidity')).toBe('$102,000.00')
  expect(await tile('Cash')).toBe('$20,000.00')
  expect(await tile('Invested')).toBe('$82,000.00')
  expect(await tile('Unrealized P&L')).toBe('+$2,000.00') // 82,000 − 80,000
  expect(await tile('Return (TWR)')).toBe('+2.00%') // 102,000 / 100,000
  expect(await tile('Day P&L')).toBe('−$500.00') // 100 × (550 − 545) + 100 × (270 − 280)
  expect(screen.getByRole('region', { name: 'Top gainers' })).toHaveTextContent('VOO+$500.00 (+0.92%)')
  expect(screen.getByRole('region', { name: 'Top losers' })).toHaveTextContent('ADBE−$1,000.00 (−3.57%)')
  expect(await screen.findByRole('img', { name: /from \$100,000\.00 on Jun 16, 2026 to \$102,000\.00/ }, chartLoad)).toBeInTheDocument()

  await userEvent.click(screen.getByRole('button', { name: 'ILS' }))
  expect(await tile('Net liquidity')).toBe('₪408,000.00') // 102,000 × 4
})

it('changes the chart range', async () => {
  await open('Test portfolio ($100K)')
  await userEvent.click(await screen.findByRole('button', { name: '1W' }, chartLoad))
  expect(screen.getByRole('button', { name: '1W' })).toHaveAttribute('aria-pressed', 'true')
  expect(screen.getByRole('button', { name: 'ALL' })).toHaveAttribute('aria-pressed', 'false')
})

it('ticks the first steps that are done, and keeps the list until the first trade', async () => {
  await saveTransaction({ id: 'd', accountId: 'main', date: '2026-12-01', type: 'DEPOSIT', currency: 'USD', amount: '1000.00' })
  await open('Long-term')
  expect(await tile('Net liquidity')).toBe('$1,000.00')
  expect(await tile('Return (TWR)')).toBe('0.00%') // a deposit is not a gain
  const list = within(screen.getByRole('region', { name: 'Get started' }))
  expect(list.getAllByText('Done')).toHaveLength(3)
  expect(list.getByRole('link', { name: 'Open Transactions' })).toBeInTheDocument()
})
