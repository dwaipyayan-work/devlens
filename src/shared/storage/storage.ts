export type KeyValueStorage = Pick<Storage, 'getItem' | 'setItem'>

export type StoreConfig<T> = {
  /** Name without the prefix: 'bugs' is stored as 'devlens:bugs'. */
  key: string
  version: number
  defaultValue: T
  isValid: (data: unknown) => data is T
  /** migrations[1] turns version 1 data into version 2 data, and so on. */
  migrations?: Record<number, (data: unknown) => unknown>
}

export type SaveResult =
  | { ok: true }
  | { ok: false; error: 'corrupt-copy-failed' | 'save-failed' }

// Reading localStorage itself can throw when the browser blocks it, so look it up on each use.
const browserStorage: KeyValueStorage = {
  getItem: (key) => localStorage.getItem(key),
  setItem: (key, value) => localStorage.setItem(key, value),
}

export function load<T>(config: StoreConfig<T>, storage: KeyValueStorage = browserStorage): T {
  const key = storageKey(config)
  try {
    const text = storage.getItem(key)
    if (text === null) return config.defaultValue
    const result = read(config, text)
    if (result.ok) return result.data
    keepCorruptCopy(key, text, storage)
  } catch {
    // Storage is blocked or full. Nothing was overwritten, and save() checks again.
  }
  return config.defaultValue
}

export function save<T>(
  config: StoreConfig<T>,
  data: T,
  storage: KeyValueStorage = browserStorage,
): SaveResult {
  const key = storageKey(config)
  try {
    const text = JSON.stringify({ version: config.version, data })
    // Never replace good data with something load() would reject.
    if (!read(config, text).ok) return { ok: false, error: 'save-failed' }

    const previous = storage.getItem(key)
    if (previous !== null && !read(config, previous).ok) {
      try {
        keepCorruptCopy(key, previous, storage)
      } catch {
        return { ok: false, error: 'corrupt-copy-failed' }
      }
    }
    storage.setItem(key, text)
    return { ok: true }
  } catch {
    return { ok: false, error: 'save-failed' }
  }
}

function storageKey<T>(config: StoreConfig<T>): string {
  return `devlens:${config.key}`
}

function read<T>(config: StoreConfig<T>, text: string): { ok: true; data: T } | { ok: false } {
  try {
    const stored: unknown = JSON.parse(text)
    if (!isEnvelope(stored) || stored.version > config.version) return { ok: false }
    let data = stored.data
    for (let version = stored.version; version < config.version; version++) {
      const migrate = config.migrations?.[version]
      if (!migrate) return { ok: false }
      data = migrate(data)
    }
    return config.isValid(data) ? { ok: true, data } : { ok: false }
  } catch {
    return { ok: false }
  }
}

function isEnvelope(value: unknown): value is { version: number; data: unknown } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'data' in value &&
    'version' in value &&
    Number.isInteger(value.version) &&
    Number(value.version) >= 1
  )
}

/** Uses <key>:corrupt, then <key>:corrupt-2 and so on, so no earlier copy is overwritten. */
function keepCorruptCopy(key: string, text: string, storage: KeyValueStorage): void {
  for (let copy = 1; ; copy++) {
    const copyKey = copy === 1 ? `${key}:corrupt` : `${key}:corrupt-${copy}`
    const existing = storage.getItem(copyKey)
    if (existing === text) return
    if (existing === null) {
      storage.setItem(copyKey, text)
      return
    }
  }
}
