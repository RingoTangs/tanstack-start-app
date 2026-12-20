import {
  queryOptions,
  useQueryClient,
  useSuspenseQuery,
} from '@tanstack/react-query'
import { createFileRoute, Link } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { Button } from '@/components/ui/Button'

const getExample = createServerFn({ method: 'GET' }).handler(async () => {
  await new Promise((resolve) => setTimeout(resolve, 300))
  return {
    message: 'Hello from the server',
    generatedAt: new Date().toISOString(),
    id: crypto.randomUUID(),
  }
})

function exampleOptions() {
  return queryOptions({ queryKey: ['example'], queryFn: () => getExample() })
}

export const Route = createFileRoute('/query')({
  head: () => ({ meta: [{ title: 'TanStack Query' }] }),
  loader: {
    staleReloadMode: 'blocking',
    handler: async ({ context }) => {
      await context.queryClient.query(exampleOptions())
    },
  },
  component: QueryPage,
})

function QueryPage() {
  const client = useQueryClient()
  const { data, isFetching, isRefetchError, refetch } =
    useSuspenseQuery(exampleOptions())
  return (
    <main className="mx-auto max-w-xl space-y-6 p-8">
      <Link to="/" className="text-link underline">
        ← Home
      </Link>
      <h1 className="text-3xl font-bold">TanStack Query</h1>
      <p>
        The loader primes the cache. Return within 30 seconds to reuse fresh
        data. After that, navigation waits for fresh data. Refresh fetches
        immediately. Invalidating marks the query stale and refetches it while
        this page is active.
      </p>
      <section className="bg-card border-border space-y-3 rounded-xl border p-6">
        <h2>{data.message}</h2>
        <p>Generated at {data.generatedAt}</p>
        <p className="break-all">Request ID: {data.id}</p>
        <div className="flex flex-wrap gap-3">
          <Button disabled={isFetching} onClick={() => void refetch()}>
            Refresh
          </Button>
          <Button
            variant="outline"
            disabled={isFetching}
            onClick={() =>
              void client.invalidateQueries({
                queryKey: exampleOptions().queryKey,
              })
            }
          >
            Invalidate cache
          </Button>
        </div>
        <p role="status">
          {isFetching
            ? 'Refreshing…'
            : isRefetchError
              ? 'Refresh failed. Showing cached data.'
              : 'Data ready'}
        </p>
      </section>
    </main>
  )
}
