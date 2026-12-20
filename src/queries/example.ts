import { queryOptions } from '@tanstack/react-query'
import { createServerFn } from '@tanstack/react-start'

const getExample = createServerFn({ method: 'GET' }).handler(async () => {
  await new Promise((resolve) => setTimeout(resolve, 300))
  return {
    message: 'Hello from the server',
    generatedAt: new Date().toISOString(),
    id: crypto.randomUUID(),
  }
})

export function exampleOptions() {
  return queryOptions({ queryKey: ['example'], queryFn: () => getExample() })
}
