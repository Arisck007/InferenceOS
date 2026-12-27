import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { expect, it } from 'vitest'
import { App } from '../app/App'
import { fakeAuth } from '../test/fakeAuth'

it('shows the test portfolio in dollars, then in shekels', async () => {
  render(
    <MemoryRouter initialEntries={['/portfolio']}>
      <App authClient={fakeAuth({ signedIn: true })} />
    </MemoryRouter>,
  )
  expect(await screen.findByText(/No holdings yet/)).toBeInTheDocument()
  await userEvent.selectOptions(screen.getByLabelText('Portfolio'), 'Test portfolio ($100K)')

  const row = async (symbol: string) => (await screen.findByRole('row', { name: new RegExp(symbol) })).textContent
  // Cash 100,000 − 50,000 − 30,000 = 20,000; VOO 55,000 and ADBE 27,000 make 102,000 in total
  expect(await row('VOO')).toBe('VOO100$500.00$550.00$55,000.00+$5,000.00 (+10.00%)53.92%')
  expect(await row('ADBE')).toBe('ADBE100$300.00$270.00$27,000.00−$3,000.00 (−10.00%)26.47%')
  const total = screen.getByText('Net liquidity').parentElement as HTMLElement
  expect(within(total).getByText('$102,000.00')).toBeInTheDocument()

  await userEvent.click(screen.getByRole('button', { name: 'ILS' }))
  expect(within(total).getByText('₪408,000.00')).toBeInTheDocument() // × 4.0000
})
