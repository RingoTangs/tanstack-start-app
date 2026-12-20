import { Await, createFileRoute, Link } from '@tanstack/react-router'

function resolveAfter<T>(ms: number, data: T): Promise<T> {
  return new Promise((resolve) => setTimeout(resolve, ms, data))
}

export const Route = createFileRoute('/streaming')({
  head: () => ({ meta: [{ title: 'Streaming SSR' }] }),
  loader: () => {
    const overview = resolveAfter(1_200, [
      { label: 'Visits today', value: '1,284' },
      { label: 'New members', value: '36' },
      { label: 'Orders', value: '92' },
    ])
    const activity = resolveAfter(3_000, [
      {
        id: 'order',
        title: 'Order #1024 completed',
        detail: 'A customer in Shanghai completed an order.',
      },
      {
        id: 'member',
        title: 'Member joined',
        detail: 'The team welcomed its 36th member today.',
      },
      {
        id: 'report',
        title: 'Report ready',
        detail: 'Visit and order totals are ready.',
      },
    ])

    return { overview, activity }
  },
  component: StreamingPage,
})

function LoadingSection({ label }: { label: string }) {
  return (
    <div role="status" className="min-h-48 space-y-4">
      <p className="text-muted-foreground text-sm">{label}</p>
      <div aria-hidden="true" className="space-y-4 motion-safe:animate-pulse">
        <div className="bg-muted h-6 w-3/4 rounded" />
        <div className="bg-muted h-6 w-full rounded" />
        <div className="bg-muted h-6 w-1/2 rounded" />
      </div>
    </div>
  )
}

function StreamingPage() {
  const { overview, activity } = Route.useLoaderData()

  return (
    <main className="bg-background text-foreground min-h-svh px-6 py-12">
      <div className="mx-auto max-w-5xl space-y-8">
        <header className="space-y-4">
          <Link
            to="/"
            className="text-muted-foreground text-sm underline underline-offset-4"
          >
            ← Home
          </Link>
          <h1 className="text-3xl font-bold tracking-tight">Streaming SSR</h1>
          <p className="text-muted-foreground max-w-3xl leading-relaxed">
            The shell arrives first. Overview and activity arrive after about
            1.2 and 3 seconds. Each section loads independently.
          </p>
          <a
            href="/streaming"
            className="text-link inline-block text-sm underline underline-offset-4"
          >
            Reload to watch the stream
          </a>
        </header>

        <div className="grid items-start gap-6 md:grid-cols-2">
          <section
            aria-labelledby="overview-heading"
            className="bg-card text-card-foreground border-border rounded-xl border p-6"
          >
            <div className="mb-6 flex items-center justify-between gap-4">
              <h2 id="overview-heading" className="text-lg font-semibold">
                Overview
              </h2>
              <span className="bg-muted text-muted-foreground rounded-full px-3 py-1 text-xs">
                1.2 seconds
              </span>
            </div>
            <Await
              promise={overview}
              fallback={<LoadingSection label="Loading overview…" />}
            >
              {(stats) => (
                <dl className="min-h-48 space-y-5">
                  {stats.map((stat) => (
                    <div
                      key={stat.label}
                      className="flex items-baseline justify-between gap-4"
                    >
                      <dt className="text-muted-foreground text-sm">
                        {stat.label}
                      </dt>
                      <dd className="text-2xl font-semibold tabular-nums">
                        {stat.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </Await>
          </section>

          <section
            aria-labelledby="activity-heading"
            className="bg-card text-card-foreground border-border rounded-xl border p-6"
          >
            <div className="mb-6 flex items-center justify-between gap-4">
              <h2 id="activity-heading" className="text-lg font-semibold">
                Recent activity
              </h2>
              <span className="bg-muted text-muted-foreground rounded-full px-3 py-1 text-xs">
                3 seconds
              </span>
            </div>
            <Await
              promise={activity}
              fallback={<LoadingSection label="Loading activity…" />}
            >
              {(events) => (
                <ul className="min-h-48 space-y-5">
                  {events.map((event) => (
                    <li key={event.id} className="space-y-1">
                      <h3 className="text-sm font-medium">{event.title}</h3>
                      <p className="text-muted-foreground text-sm">
                        {event.detail}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </Await>
          </section>
        </div>

        <aside className="bg-muted text-muted-foreground rounded-xl p-6 text-sm leading-relaxed">
          <h2 className="text-foreground mb-2 font-semibold">
            How to observe streaming
          </h2>
          <p>
            Reload to see HTML arrive in chunks. Client navigation loads the
            same data in the browser. Each Await boundary has its own
            placeholder.
          </p>
          <p className="mt-2">
            Inspect the document request in the Network panel to see the
            response finish after about three seconds.
          </p>
        </aside>
      </div>
    </main>
  )
}
