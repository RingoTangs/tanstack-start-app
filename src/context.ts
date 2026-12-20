import { QueryClient } from '@tanstack/react-query'

export function getContext() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        // Reuse fresh SSR data on hydration unless a query overrides this window.
        staleTime: 30_000,
      },
    },
  })

  return {
    queryClient,
  }
}

export type RouterContext = ReturnType<typeof getContext>
