import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

afterEach(() => {
  cleanup()
  localStorage.clear()
  const root = document.documentElement
  for (const { name } of [...root.attributes]) if (name.startsWith('data-a11y')) root.removeAttribute(name)
  root.removeAttribute('style')
  document.head.querySelectorAll('link').forEach((link) => link.remove())
})
