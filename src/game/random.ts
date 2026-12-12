export interface RandomState { rng: number }

export function newSeed() {
  const [value] = crypto.getRandomValues(new Uint32Array(1))
  return value.toString(36).padStart(7, '0').toUpperCase()
}

export function hashSeed(seed: string) {
  let hash = 2166136261
  for (const char of seed) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619)
  return hash >>> 0
}

// All gameplay randomness flows through this serializable Mulberry32 state.
export function roll(s: RandomState) {
  s.rng = (s.rng + 0x6D2B79F5) >>> 0
  let t = Math.imul(s.rng ^ (s.rng >>> 15), 1 | s.rng)
  t ^= t + Math.imul(t ^ (t >>> 7), 61 | t)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

export function pick<T>(state: RandomState, pool: readonly T[]) {
  if (!pool.length) throw new RangeError('Cannot draw from an empty pool')
  return pool[Math.floor(roll(state) * pool.length)]
}

export function shuffled<T>(state: RandomState, pool: readonly T[]) {
  const result = [...pool]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(roll(state) * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}
