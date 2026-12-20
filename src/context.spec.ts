import { expect, it } from 'vitest'
import { getContext } from './context'

it('isolates query data between requests', () => {
  const a = getContext().queryClient
  const b = getContext().queryClient
  a.setQueryData(['profile'], 'private')
  expect(b.getQueryData(['profile'])).toBeUndefined()
  a.clear()
  b.clear()
})
