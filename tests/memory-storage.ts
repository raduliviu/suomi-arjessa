/** localStorage for tests. */
export function memoryStorage(start: Record<string, string> = {}): Storage {
  const m = new Map(Object.entries(start))
  return {
    get length() {
      return m.size
    },
    clear: () => m.clear(),
    getItem: (k) => m.get(k) ?? null,
    key: (n) => [...m.keys()][n] ?? null,
    removeItem: (k) => void m.delete(k),
    setItem: (k, v) => void m.set(k, v),
  }
}
