import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { App } from '../app/App'
import { fakeAuth } from '../test/fakeAuth'
import { STORAGE_KEY } from '../accessibility/settings'

const root = () => document.documentElement

function renderApp() {
  return render(
    <MemoryRouter>
      <App authClient={fakeAuth({ signedIn: true })} />
    </MemoryRouter>,
  )
}

async function openMenu() {
  const user = userEvent.setup()
  renderApp()
  await screen.findByRole('heading', { level: 1, name: 'Dashboard' })
  await user.click(screen.getByRole('button', { name: /^Accessibility menu/ }))
  return { user, dialog: screen.getByRole('dialog', { name: 'Accessibility' }) }
}

describe('accessibility menu', () => {
  it('opens from the floating button and focuses the close button', async () => {
    const { dialog } = await openMenu()
    expect(screen.getByRole('button', { name: /^Accessibility menu/ })).toHaveAttribute('aria-expanded', 'true')
    expect(within(dialog).getByRole('button', { name: 'Close accessibility menu' })).toHaveFocus()
  })

  it('is the first stop when tabbing through the page', async () => {
    const user = userEvent.setup()
    renderApp()
    await screen.findByRole('heading', { level: 1, name: 'Dashboard' })
    await user.tab()
    expect(screen.getByRole('button', { name: /^Accessibility menu/ })).toHaveFocus()
  })

  it('closes with Escape and returns focus to the button', async () => {
    const { user } = await openMenu()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^Accessibility menu/ })).toHaveFocus()
  })

  it('closes when clicking outside the menu', async () => {
    const { user } = await openMenu()
    await user.click(screen.getByRole('heading', { level: 1, name: 'Dashboard' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it.each([
    ['Readable font', 'data-a11y-readable-font', ''],
    ['High contrast', 'data-a11y-contrast', 'high'],
    ['Highlight links', 'data-a11y-highlight-links', ''],
    ['Highlight headings', 'data-a11y-highlight-headings', ''],
    ['Large cursor', 'data-a11y-cursor', 'large'],
    ['Black cursor', 'data-a11y-cursor', 'black'],
    ['Pause animations', 'data-a11y-pause-animations', ''],
  ])('%s turns on and off', async (label, attribute, value) => {
    const { user, dialog } = await openMenu()
    const toggle = within(dialog).getByRole('button', { name: label })

    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-pressed', 'true')
    expect(root().getAttribute(attribute)).toBe(value)

    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-pressed', 'false')
    expect(root().hasAttribute(attribute)).toBe(false)
  })

  it('steps text size between 100% and 150%', async () => {
    const { user, dialog } = await openMenu()
    const increase = within(dialog).getByRole('button', { name: 'Increase text size' })
    const decrease = within(dialog).getByRole('button', { name: 'Decrease text size' })
    expect(decrease).toBeDisabled()

    await user.click(increase)
    expect(root().getAttribute('data-a11y-text-size')).toBe('1')
    expect(within(dialog).getByText('115%')).toBeInTheDocument()

    await user.click(increase)
    await user.click(increase)
    expect(within(dialog).getByText('150%')).toBeInTheDocument()
    expect(increase).toBeDisabled()

    await user.click(decrease)
    expect(root().getAttribute('data-a11y-text-size')).toBe('2')
  })

  it('steps line spacing and returns to the default', async () => {
    const { user, dialog } = await openMenu()
    await user.click(within(dialog).getByRole('button', { name: 'Increase line spacing' }))
    expect(root().getAttribute('data-a11y-line-spacing')).toBe('1')
    await user.click(within(dialog).getByRole('button', { name: 'Decrease line spacing' }))
    expect(root().hasAttribute('data-a11y-line-spacing')).toBe(false)
  })

  it('shows how many adjustments are active and resets them all', async () => {
    const { user, dialog } = await openMenu()
    const reset = within(dialog).getByRole('button', { name: 'Reset all settings' })
    expect(reset).toBeDisabled()

    await user.click(within(dialog).getByRole('button', { name: 'High contrast' }))
    await user.click(within(dialog).getByRole('button', { name: 'Increase text size' }))
    expect(screen.getByRole('button', { name: 'Accessibility menu, 2 active' })).toBeInTheDocument()

    await user.click(reset)
    expect(screen.getByRole('button', { name: 'Accessibility menu' })).toBeInTheDocument()
    expect([...root().attributes].filter(({ name }) => name.startsWith('data-a11y'))).toEqual([])
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull()
  })

  it('remembers the settings on the next visit', async () => {
    const { user, dialog } = await openMenu()
    await user.click(within(dialog).getByRole('button', { name: 'High contrast' }))
    await user.click(within(dialog).getByRole('button', { name: 'Increase line spacing' }))

    cleanup()
    root().removeAttribute('data-a11y-contrast')
    root().removeAttribute('data-a11y-line-spacing')

    renderApp()
    expect(root().getAttribute('data-a11y-contrast')).toBe('high')
    expect(root().getAttribute('data-a11y-line-spacing')).toBe('1')
  })
})
