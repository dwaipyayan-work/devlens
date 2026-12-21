import { expect, test } from 'vitest'
import { memoryStorage } from './memoryStorage'

test('returns null for a missing key', () => {
  expect(memoryStorage().getItem('missing')).toBeNull()
})

test('returns initial and saved text', () => {
  const storage = memoryStorage({ first: 'one' })
  storage.setItem('second', 'two')
  expect(storage.getItem('first')).toBe('one')
  expect(storage.getItem('second')).toBe('two')
})

test('each storage is separate', () => {
  memoryStorage().setItem('key', 'text')
  expect(memoryStorage().getItem('key')).toBeNull()
})
