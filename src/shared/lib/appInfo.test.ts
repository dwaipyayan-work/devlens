import { expect, test } from 'vitest'
import { APP_NAME, APP_TAGLINE } from './appInfo'

test('the app is named DevLens', () => {
  expect(APP_NAME).toBe('DevLens')
})

test('the tagline describes the app', () => {
  expect(APP_TAGLINE).toBe('A lightweight developer productivity workspace.')
})
