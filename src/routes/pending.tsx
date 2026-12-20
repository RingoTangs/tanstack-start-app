import { createFileRoute, Link } from '@tanstack/react-router'

export const Route = createFileRoute('/pending')({
  head: () => ({ meta: [{ title: 'Route Pending' }] }),
  gcTime: 0,
  loader: async () => {
    await new Promise<void>((resolve) => setTimeout(resolve, 2_000))
    return { message: 'The simulated task is complete.' }
  },
  component: PendingExamplePage,
})

function PendingExamplePage() {
  const { message } = Route.useLoaderData()

  return (
    <main className="bg-background text-foreground min-h-svh px-6 py-12">
      <div className="mx-auto max-w-2xl space-y-6">
        <h1 className="text-3xl font-bold tracking-tight">Route Pending</h1>
        <div className="bg-card text-card-foreground border-border rounded-xl border p-6">
          <h2 className="text-lg font-semibold">Ready</h2>
          <p className="text-muted-foreground mt-2">{message}</p>
        </div>
        <div className="text-muted-foreground space-y-3 text-sm leading-relaxed">
          <p>
            Start here from Home. After 150 ms the router shows a loading
            indicator until the two-second task finishes.
          </p>
          <p>
            Go home and return to repeat the example. A full reload renders on
            the server.
          </p>
          <p>
            Streaming SSR displays the page shell immediately. This route waits
            for its loader before rendering.
          </p>
        </div>
        <div className="flex flex-wrap gap-6 text-sm">
          <Link to="/" className="text-link underline underline-offset-4">
            ← Home
          </Link>
          <Link
            to="/streaming"
            preload={false}
            className="text-link underline underline-offset-4"
          >
            Compare Streaming SSR →
          </Link>
        </div>
      </div>
    </main>
  )
}
