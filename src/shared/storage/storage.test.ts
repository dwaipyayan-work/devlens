import { describe, expect, test } from 'vitest'
import { memoryStorage } from './memoryStorage'
import { load, save, type KeyValueStorage, type StoreConfig } from './storage'

type Note = { text: string; tags: string[] }

const isNotes = (data: unknown): data is Note[] =>
  Array.isArray(data) &&
  data.every((note) => typeof note?.text === 'string' && Array.isArray(note.tags))

// Version 1 was a list of strings, version 2 added objects, version 3 added tags.
const notes: StoreConfig<Note[]> = {
  key: 'notes',
  version: 3,
  defaultValue: [],
  isValid: isNotes,
  migrations: {
    1: (data) => (data as string[]).map((text) => ({ text })),
    2: (data) => (data as { text: string }[]).map((note) => ({ ...note, tags: ['migrated'] })),
  },
}

const KEY = 'devlens:notes'
const sample: Note[] = [{ text: 'naïve ✓\n"quoted"', tags: ['a', 'b'] }]

/** Storage whose writes fail for the keys that match. */
function failingWrites(storage: KeyValueStorage, fails: (key: string) => boolean): KeyValueStorage {
  return {
    getItem: storage.getItem,
    setItem: (key, value) => {
      if (fails(key)) throw new Error('QuotaExceededError')
      storage.setItem(key, value)
    },
  }
}

test('saved data loads back unchanged', () => {
  const storage = memoryStorage()
  expect(save(notes, sample, storage)).toEqual({ ok: true })
  expect(load(notes, storage)).toEqual(sample)
})

test('a missing key returns the default value', () => {
  const storage = memoryStorage()
  expect(load(notes, storage)).toEqual([])
  expect(storage.getItem(`${KEY}:corrupt`)).toBeNull()
})

test('data is stored under a devlens: key together with its version number', () => {
  const storage = memoryStorage()
  save(notes, [{ text: 'hi', tags: [] }], storage)
  expect(storage.getItem(KEY)).toBe('{"version":3,"data":[{"text":"hi","tags":[]}]}')
})

describe('older data is migrated one version at a time to the current version', () => {
  test('from version 1', () => {
    const storage = memoryStorage({ [KEY]: '{"version":1,"data":["old"]}' })
    expect(load(notes, storage)).toEqual([{ text: 'old', tags: ['migrated'] }])
    expect(storage.getItem(`${KEY}:corrupt`)).toBeNull()
  })

  test('from version 2', () => {
    const storage = memoryStorage({ [KEY]: '{"version":2,"data":[{"text":"old"}]}' })
    expect(load(notes, storage)).toEqual([{ text: 'old', tags: ['migrated'] }])
  })

  test('and can then be saved in the current version', () => {
    const storage = memoryStorage({ [KEY]: '{"version":1,"data":["old"]}' })
    expect(save(notes, load(notes, storage), storage)).toEqual({ ok: true })
    expect(storage.getItem(KEY)).toBe(
      '{"version":3,"data":[{"text":"old","tags":["migrated"]}]}',
    )
  })
})

describe('unreadable data loads the default and is copied to <key>:corrupt before any save', () => {
  test.each([
    ['invalid JSON', '{"version":3,"data":['],
    ['empty text', ''],
    ['no version wrapper', '[]'],
    ['null', 'null'],
    ['a version that is not a whole number', '{"version":1.5,"data":[]}'],
    ['version zero', '{"version":0,"data":[]}'],
    ['a wrong shape', '{"version":3,"data":[{"text":42}]}'],
    ['a newer version', '{"version":4,"data":[]}'],
    ['a failed migration', '{"version":1,"data":"not a list"}'],
  ])('%s', (_name, text) => {
    const storage = memoryStorage({ [KEY]: text })
    expect(load(notes, storage)).toEqual([])
    expect(storage.getItem(`${KEY}:corrupt`)).toBe(text)
    expect(storage.getItem(KEY)).toBe(text)
  })

  test('a missing migration', () => {
    const text = '{"version":1,"data":["old"]}'
    const storage = memoryStorage({ [KEY]: text })
    expect(load({ ...notes, migrations: undefined }, storage)).toEqual([])
    expect(storage.getItem(`${KEY}:corrupt`)).toBe(text)
  })

  test('a later migration step that fails', () => {
    const text = '{"version":1,"data":["old"]}'
    const storage = memoryStorage({ [KEY]: text })
    const failsAtStep2: StoreConfig<Note[]> = {
      ...notes,
      migrations: {
        ...notes.migrations,
        2: () => {
          throw new Error('migration bug')
        },
      },
    }
    expect(load(failsAtStep2, storage)).toEqual([])
    expect(storage.getItem(`${KEY}:corrupt`)).toBe(text)
    expect(storage.getItem(KEY)).toBe(text)
  })

  test('a shape check that throws', () => {
    const text = '{"version":3,"data":[null]}'
    const storage = memoryStorage({ [KEY]: text })
    const throwingCheck: StoreConfig<Note[]> = {
      ...notes,
      isValid: (_data): _data is Note[] => {
        throw new Error('check bug')
      },
    }
    expect(load(throwingCheck, storage)).toEqual([])
    expect(storage.getItem(`${KEY}:corrupt`)).toBe(text)
  })

  test('saving without loading first also keeps a copy', () => {
    const storage = memoryStorage({ [KEY]: 'broken' })
    expect(save(notes, sample, storage)).toEqual({ ok: true })
    expect(storage.getItem(`${KEY}:corrupt`)).toBe('broken')
    expect(load(notes, storage)).toEqual(sample)
  })
})

test('a second corrupt value does not overwrite the first corrupt copy', () => {
  const storage = memoryStorage({ [KEY]: 'first' })
  load(notes, storage)
  storage.setItem(KEY, 'second')
  load(notes, storage)
  expect(storage.getItem(`${KEY}:corrupt`)).toBe('first')
  expect(storage.getItem(`${KEY}:corrupt-2`)).toBe('second')
})

test('a third corrupt value gets its own copy', () => {
  const storage = memoryStorage({
    [KEY]: 'third',
    [`${KEY}:corrupt`]: 'first',
    [`${KEY}:corrupt-2`]: 'second',
  })
  load(notes, storage)
  expect(storage.getItem(`${KEY}:corrupt`)).toBe('first')
  expect(storage.getItem(`${KEY}:corrupt-2`)).toBe('second')
  expect(storage.getItem(`${KEY}:corrupt-3`)).toBe('third')
})

test('loading the same corrupt value again does not add another copy', () => {
  const storage = memoryStorage({ [KEY]: 'broken' })
  load(notes, storage)
  load(notes, storage)
  save(notes, sample, storage)
  expect(storage.getItem(`${KEY}:corrupt`)).toBe('broken')
  expect(storage.getItem(`${KEY}:corrupt-2`)).toBeNull()
})

test('if the corrupt copy cannot be written, saving to that key is refused', () => {
  const inner = memoryStorage({ [KEY]: 'broken' })
  const storage = failingWrites(inner, (key) => key.includes(':corrupt'))
  expect(load(notes, storage)).toEqual([])
  expect(save(notes, sample, storage)).toEqual({ ok: false, error: 'corrupt-copy-failed' })
  expect(inner.getItem(KEY)).toBe('broken')
})

test('a failed save, such as full storage, returns an error and keeps the previous data', () => {
  const inner = memoryStorage()
  save(notes, sample, inner)
  const full = failingWrites(inner, () => true)
  expect(save(notes, [], full)).toEqual({ ok: false, error: 'save-failed' })
  expect(load(notes, full)).toEqual(sample)
})

describe('data that could not be loaded back is not saved and keeps the previous data', () => {
  const scores: StoreConfig<number[]> = {
    key: 'scores',
    version: 1,
    defaultValue: [],
    isValid: (data): data is number[] =>
      Array.isArray(data) && data.every((score) => typeof score === 'number'),
  }

  test.each([
    ['NaN, which JSON turns into null', [NaN]],
    ['undefined, which JSON leaves out', undefined as unknown as number[]],
  ])('%s', (_name, data) => {
    const storage = memoryStorage()
    save(scores, [1, 2], storage)
    expect(save(scores, data, storage)).toEqual({ ok: false, error: 'save-failed' })
    expect(load(scores, storage)).toEqual([1, 2])
    expect(storage.getItem('devlens:scores:corrupt')).toBeNull()
  })
})

test('blocked storage loads the default and refuses to save', () => {
  const blocked: KeyValueStorage = {
    getItem: () => {
      throw new Error('SecurityError')
    },
    setItem: () => {
      throw new Error('SecurityError')
    },
  }
  expect(load(notes, blocked)).toEqual([])
  expect(save(notes, sample, blocked)).toEqual({ ok: false, error: 'save-failed' })
})
