// @vitest-environment jsdom

import { ThemeProvider } from '@ringotangs/react-theme'
import { createMemoryHistory, RouterProvider } from '@tanstack/react-router'
import { render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { getRouter } from './router'

// Exercise the actual router defaults and page routes without the SSR document shell.
vi.mock('@/routes/__root', async () => {
  const { createRootRoute } = await import('@tanstack/react-router')
  return { Route: createRootRoute() }
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

it('creates independent routers and query clients', () => {
  const first = getRouter()
  const second = getRouter()
  expect(first).not.toBe(second)
  expect(first.options.context.queryClient).not.toBe(
    second.options.context.queryClient,
  )
})

async function mount(path = '/') {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  const router = getRouter()
  router.update({
    context: router.options.context,
    history: createMemoryHistory({ initialEntries: [path] }),
    scrollRestoration: false,
  })
  await router.load()
  render(
    <ThemeProvider>
      <RouterProvider router={router} />
    </ThemeProvider>,
  )
  return router
}

it('shows a missing page', async () => {
  await mount('/missing')
  expect(await screen.findByText(/Page Not Found/)).toBeInTheDocument()
})
