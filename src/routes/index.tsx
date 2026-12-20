import { isThemeMode, useTheme } from '@ringotangs/react-theme'
import { createFileRoute, Link } from '@tanstack/react-router'
import { useState } from 'react'
import { Button } from '@/components/ui/Button'

export const Route = createFileRoute('/')({ component: HomePage })

function HomePage() {
  const { theme, setTheme } = useTheme()
  const [count, setCount] = useState(0)

  return (
    <main className="bg-background text-foreground flex min-h-svh items-center justify-center px-6 py-12">
      <div className="w-full max-w-xl space-y-8 text-center">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Welcome to TanStack Start
        </h1>
        <label>
          Theme{' '}
          <select
            className="bg-card border-border rounded border p-1"
            value={theme}
            onChange={(e) => {
              if (isThemeMode(e.target.value)) setTheme(e.target.value)
            }}
          >
            <option value="system">System</option>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
        </label>

        <section
          aria-labelledby="counter-heading"
          className="bg-card text-card-foreground border-border rounded-2xl border p-8 shadow-sm"
        >
          <h2
            id="counter-heading"
            className="text-muted-foreground text-sm font-medium"
          >
            Counter
          </h2>
          <p
            aria-live="polite"
            aria-atomic="true"
            className="my-8 text-7xl font-semibold tabular-nums"
          >
            <span className="sr-only">Current count: </span>
            {count}
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Button
              variant="outline"
              size="lg"
              onClick={() => setCount((value) => value - 1)}
            >
              Decrement
            </Button>
            <Button variant="secondary" size="lg" onClick={() => setCount(0)}>
              Reset
            </Button>
            <Button size="lg" onClick={() => setCount((value) => value + 1)}>
              Increment
            </Button>
          </div>
        </section>

        <nav
          aria-label="Examples"
          className="flex flex-col items-center gap-4 text-sm"
        >
          <Link to="/query" className="text-link underline">
            TanStack Query →
          </Link>
          <p>Fetch, cache and refresh server data.</p>
          <Link
            to="/streaming"
            preload={false}
            className="text-link underline underline-offset-4"
          >
            Streaming SSR →
          </Link>
          <p>Reveal separate sections as they arrive.</p>
          <Link
            to="/pending"
            preload={false}
            className="text-link underline underline-offset-4"
          >
            Route Pending →
          </Link>
          <p>Wait for the loader before switching pages.</p>
        </nav>
      </div>
    </main>
  )
}
