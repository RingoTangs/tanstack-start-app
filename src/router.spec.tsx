// @vitest-environment jsdom

import { ThemeProvider } from '@ringotangs/react-theme'
import { createMemoryHistory, RouterProvider } from '@tanstack/react-router'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { exampleOptions } from './queries/example'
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

const loadExample = vi.hoisted(() => vi.fn())
vi.mock(import('./queries/example'), async (importOriginal) => {
  const original = await importOriginal()
  return {
    ...original,
    exampleOptions: () => ({
      ...original.exampleOptions(),
      queryFn: loadExample,
    }),
  }
})

async function mount(path = '/') {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  const router = getRouter()
  router.options.context.queryClient.setQueryDefaults(
    exampleOptions().queryKey,
    { retry: false },
  )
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

it('shows pending feedback on repeated navigation', async () => {
  const router = await mount()
  expect(
    screen.getByRole('heading', { name: 'Welcome to TanStack Start' }),
  ).toBeInTheDocument()

  vi.useFakeTimers()
  try {
    await act(async () => {
      fireEvent.click(screen.getByRole('link', { name: 'Route Pending →' }))
    })
    await act(async () => vi.advanceTimersByTimeAsync(149))
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Welcome to TanStack Start' }),
    ).toBeInTheDocument()

    await act(async () => vi.advanceTimersByTimeAsync(1))
    expect(screen.getByRole('status')).toHaveTextContent('Loading...')
    expect(
      screen.queryByRole('heading', { name: 'Ready' }),
    ).not.toBeInTheDocument()

    await act(async () => vi.advanceTimersByTimeAsync(2_000))
    expect(screen.getByRole('heading', { name: 'Ready' })).toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()

    await act(async () => {
      fireEvent.click(screen.getByRole('link', { name: '← Home' }))
    })
    expect(
      screen.getByRole('heading', { name: 'Welcome to TanStack Start' }),
    ).toBeInTheDocument()
    await act(async () => {
      fireEvent.click(screen.getByRole('link', { name: 'Route Pending →' }))
    })
    await act(async () => vi.advanceTimersByTimeAsync(150))
    expect(screen.getByRole('status')).toHaveTextContent('Loading...')
    await act(async () => vi.advanceTimersByTimeAsync(2_000))
    expect(screen.getByRole('heading', { name: 'Ready' })).toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  } finally {
    router.options.context.queryClient.clear()
  }
})

it('updates the counter and theme', async () => {
  await mount()
  const click = (name: string) =>
    fireEvent.click(screen.getByRole('button', { name }))
  expect(screen.getByText('0')).toBeInTheDocument()
  click('Increment')
  expect(screen.getByText('1')).toBeInTheDocument()
  click('Decrement')
  click('Decrement')
  expect(screen.getByText('-1')).toBeInTheDocument()
  click('Reset')
  expect(screen.getByText('0')).toBeInTheDocument()
  for (const value of ['dark', 'light', 'system']) {
    fireEvent.change(screen.getByRole('combobox'), { target: { value } })
    expect(screen.getByRole('combobox')).toHaveValue(value)
    if (value !== 'system')
      expect(document.documentElement.classList.contains('dark')).toBe(
        value === 'dark',
      )
  }
  localStorage.clear()
})

it('shows a missing page', async () => {
  await mount('/missing')
  expect(await screen.findByText(/Page Not Found/)).toBeInTheDocument()
})

it('reuses loader data and refetches on refresh and invalidation', async () => {
  loadExample
    .mockReset()
    .mockResolvedValueOnce({ message: 'First result' })
    .mockResolvedValueOnce({ message: 'Second result' })
    .mockResolvedValueOnce({ message: 'Third result' })
  const router = await mount('/query')
  await screen.findByText('First result')
  expect(loadExample).toHaveBeenCalledTimes(1)
  fireEvent.click(screen.getByRole('button', { name: 'Refresh' }))
  await screen.findByText('Second result')
  expect(loadExample).toHaveBeenCalledTimes(2)
  fireEvent.click(screen.getByRole('button', { name: 'Invalidate cache' }))
  await screen.findByText('Third result')
  expect(loadExample).toHaveBeenCalledTimes(3)
  router.options.context.queryClient.clear()
})

it('recovers after a failed loader', async () => {
  loadExample
    .mockReset()
    .mockRejectedValueOnce(new Error('Unavailable'))
    .mockResolvedValue({ message: 'Recovered' })
  const router = await mount('/query')
  fireEvent.click(await screen.findByRole('button', { name: 'Try Again' }))
  await screen.findByText('Recovered')
  router.options.context.queryClient.clear()
})

it('shares a preload with navigation and fresh revisits', async () => {
  loadExample.mockReset().mockResolvedValue({ message: 'Fresh' })
  const router = await mount()
  await act(async () => {
    await router.preloadRoute({ to: '/query' })
  })
  expect(loadExample).toHaveBeenCalledTimes(1)
  for (const to of ['/query', '/', '/query'] as const) {
    await act(async () => {
      await router.navigate({ to })
    })
  }
  await screen.findByText('Fresh')
  expect(loadExample).toHaveBeenCalledTimes(1)
  router.options.context.queryClient.clear()
})

it('waits for new data when returning to a stale query', async () => {
  let finish!: () => void
  const pending = new Promise<void>((resolve) => {
    finish = resolve
  })
  loadExample
    .mockReset()
    .mockResolvedValueOnce({ message: 'Old' })
    .mockImplementationOnce(async () => {
      await pending
      return { message: 'Updated' }
    })
  const router = await mount('/query')
  await screen.findByText('Old')
  await act(async () => {
    await router.navigate({ to: '/' })
  })
  const client = router.options.context.queryClient
  client.setQueryData(exampleOptions().queryKey, (old) => old, {
    updatedAt: Date.now() - 31000,
  })
  await act(async () => {
    void router.navigate({ to: '/query' })
  })
  await waitFor(() => expect(loadExample).toHaveBeenCalledTimes(2))
  expect(screen.queryByText('Old')).not.toBeInTheDocument()
  expect(router.state.isLoading).toBe(true)
  finish()
  await screen.findByText('Updated')
  expect(loadExample).toHaveBeenCalledTimes(2)
  client.clear()
})

it('keeps cached results when a refresh fails', async () => {
  loadExample
    .mockReset()
    .mockResolvedValueOnce({ message: 'Cached' })
    .mockRejectedValueOnce(new Error('Offline'))
  const router = await mount('/query')
  fireEvent.click(await screen.findByRole('button', { name: 'Refresh' }))
  await screen.findByText('Refresh failed. Showing cached data.')
  expect(screen.getByText('Cached')).toBeInTheDocument()
  router.options.context.queryClient.clear()
})

it('allows another retry after a second loader failure', async () => {
  loadExample
    .mockReset()
    .mockRejectedValueOnce(new Error('Unavailable'))
    .mockRejectedValueOnce(new Error('Still unavailable'))
    .mockResolvedValue({ message: 'Success' })
  const router = await mount('/query')
  fireEvent.click(await screen.findByRole('button', { name: 'Try Again' }))
  await screen.findByText(/Still unavailable/)
  fireEvent.click(screen.getByRole('button', { name: 'Try Again' }))
  await screen.findByText('Success')
  expect(loadExample).toHaveBeenCalledTimes(3)
  router.options.context.queryClient.clear()
})
