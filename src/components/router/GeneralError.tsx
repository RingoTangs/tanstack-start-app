import type { ErrorComponentProps } from '@tanstack/react-router'
import { useQueryErrorResetBoundary } from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'
import { Button } from '@/components/ui/Button'

export function GeneralError({ error, reset }: ErrorComponentProps) {
  const router = useRouter()
  const boundary = useQueryErrorResetBoundary()
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-4 p-6">
      <h1 className="text-3xl font-bold">Something went wrong</h1>
      {import.meta.env.DEV && (
        <pre className="max-w-full overflow-auto">{String(error)}</pre>
      )}
      <div className="flex flex-wrap gap-3">
        <Button
          onClick={async () => {
            boundary.reset()
            await router.invalidate()
            reset()
          }}
        >
          Try Again
        </Button>
        <Button
          variant="outline"
          onClick={() =>
            router.history.canGoBack()
              ? router.history.back()
              : router.navigate({ to: '/' })
          }
        >
          Go Back
        </Button>
        <Button variant="outline" onClick={() => router.navigate({ to: '/' })}>
          Back to Home
        </Button>
      </div>
    </main>
  )
}
