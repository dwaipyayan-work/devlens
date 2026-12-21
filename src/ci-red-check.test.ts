import { expect, test } from 'vitest'

test('temporary: ci must fail on a failing test (#4)', () => {
  expect('red').toBe('green')
})
