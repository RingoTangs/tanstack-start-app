// @vitest-environment jsdom

import { ThemeProvider } from '@ringotangs/react-theme'
import { createMemoryHistory, RouterProvider } from '@tanstack/react-router'
import { act, fireEvent, render, screen } from '@testing-library/react'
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

const loadExample = vi.hoisted(() => vi.fn())
vi.mock('@/queries/example', () => ({
  exampleOptions: () => ({
    queryKey: ['example'],
    queryFn: loadExample,
    retry: false,
  }),
}))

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
  fireEvent.click(screen.getByRole('button', { name: 'Invalidate cache' }))
  await screen.findByText('Third result')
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
