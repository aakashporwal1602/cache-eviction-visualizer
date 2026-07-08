// ─── LRU Cache ───────────────────────────────────────────────────────────────
// Least Recently Used: evict the key that was accessed longest ago
export class LRUCache {
  constructor(capacity) {
    this.capacity = capacity
    this.map = new Map() // key -> value (insertion order = access order)
    this.hits = 0
    this.misses = 0
    this.evictions = 0
  }

  get(key) {
    if (!this.map.has(key)) { this.misses++; return { hit: false, evicted: null } }
    // Move to end (most recently used)
    const val = this.map.get(key)
    this.map.delete(key)
    this.map.set(key, val)
    this.hits++
    return { hit: true, evicted: null }
  }

  put(key, value = key) {
    let evicted = null
    if (this.map.has(key)) {
      this.map.delete(key)
    } else if (this.map.size >= this.capacity) {
      // Evict least recently used (first key in Map)
      evicted = this.map.keys().next().value
      this.map.delete(evicted)
      this.evictions++
    }
    this.map.set(key, value)
    return evicted
  }

  access(key) {
    const { hit, evicted: getEvicted } = this.get(key)
    let putEvicted = null
    if (!hit) putEvicted = this.put(key, key)
    return { hit, evicted: putEvicted }
  }

  getState() {
    // Return items from MRU (end) to LRU (start)
    const items = [...this.map.entries()].reverse()
    return items.map(([k], i) => ({ key: k, rank: i, label: i === 0 ? 'MRU' : i === items.length - 1 ? 'LRU →evict' : '' }))
  }

  reset(capacity) {
    this.capacity = capacity; this.map.clear()
    this.hits = 0; this.misses = 0; this.evictions = 0
  }

  get hitRate() { const t = this.hits + this.misses; return t === 0 ? 0 : Math.round((this.hits / t) * 100) }
}

// ─── LFU Cache ───────────────────────────────────────────────────────────────
// Least Frequently Used: evict the key accessed the fewest times
export class LFUCache {
  constructor(capacity) {
    this.capacity = capacity
    this.keyMap = new Map()   // key -> { value, freq }
    this.freqMap = new Map()  // freq -> Set of keys (insertion order for tie-breaking)
    this.minFreq = 0
    this.hits = 0; this.misses = 0; this.evictions = 0
  }

  _incrementFreq(key) {
    const item = this.keyMap.get(key)
    const oldFreq = item.freq
    item.freq++
    this.freqMap.get(oldFreq).delete(key)
    if (this.freqMap.get(oldFreq).size === 0) {
      this.freqMap.delete(oldFreq)
      if (this.minFreq === oldFreq) this.minFreq++
    }
    if (!this.freqMap.has(item.freq)) this.freqMap.set(item.freq, new Set())
    this.freqMap.get(item.freq).add(key)
  }

  access(key) {
    if (this.keyMap.has(key)) {
      this._incrementFreq(key)
      this.hits++
      return { hit: true, evicted: null }
    }
    this.misses++
    let evicted = null
    if (this.keyMap.size >= this.capacity) {
      const minFreqSet = this.freqMap.get(this.minFreq)
      evicted = minFreqSet.values().next().value
      minFreqSet.delete(evicted)
      if (minFreqSet.size === 0) this.freqMap.delete(this.minFreq)
      this.keyMap.delete(evicted)
      this.evictions++
    }
    this.keyMap.set(key, { value: key, freq: 1 })
    if (!this.freqMap.has(1)) this.freqMap.set(1, new Set())
    this.freqMap.get(1).add(key)
    this.minFreq = 1
    return { hit: false, evicted }
  }

  getState() {
    return [...this.keyMap.entries()]
      .map(([k, v]) => ({ key: k, freq: v.freq }))
      .sort((a, b) => b.freq - a.freq)
      .map((item, i, arr) => ({
        ...item,
        rank: i,
        label: i === arr.length - 1 ? 'LFU →evict' : i === 0 ? 'MFU' : ''
      }))
  }

  reset(capacity) {
    this.capacity = capacity; this.keyMap.clear(); this.freqMap.clear()
    this.minFreq = 0; this.hits = 0; this.misses = 0; this.evictions = 0
  }

  get hitRate() { const t = this.hits + this.misses; return t === 0 ? 0 : Math.round((this.hits / t) * 100) }
}

// ─── FIFO Cache ──────────────────────────────────────────────────────────────
// First In First Out: evict the key that has been in cache the longest
export class FIFOCache {
  constructor(capacity) {
    this.capacity = capacity
    this.queue = []  // insertion order
    this.set = new Set()
    this.hits = 0; this.misses = 0; this.evictions = 0
  }

  access(key) {
    if (this.set.has(key)) {
      this.hits++
      return { hit: true, evicted: null }
    }
    this.misses++
    let evicted = null
    if (this.queue.length >= this.capacity) {
      evicted = this.queue.shift()
      this.set.delete(evicted)
      this.evictions++
    }
    this.queue.push(key)
    this.set.add(key)
    return { hit: false, evicted }
  }

  getState() {
    return [...this.queue].reverse().map((k, i) => ({
      key: k, rank: i,
      label: i === 0 ? 'Newest' : i === this.queue.length - 1 ? 'FIFO →evict' : ''
    }))
  }

  reset(capacity) {
    this.capacity = capacity; this.queue = []; this.set.clear()
    this.hits = 0; this.misses = 0; this.evictions = 0
  }

  get hitRate() { const t = this.hits + this.misses; return t === 0 ? 0 : Math.round((this.hits / t) * 100) }
}

// ─── Access Pattern Generators ────────────────────────────────────────────────
export const PATTERNS = {
  random: {
    label: '🎲 Random',
    desc: 'Completely random key access — low hit rate expected',
    generate: (keyspace) => keyspace[Math.floor(Math.random() * keyspace.length)],
  },
  temporal: {
    label: '🔥 Temporal Locality',
    desc: 'Recent keys accessed more — LRU excels here',
    generate: (keyspace, tick) => {
      // 70% chance: pick from last 3 accessed
      if (Math.random() < 0.7 && tick > 0) {
        const recent = keyspace.slice(0, Math.min(3, keyspace.length))
        return recent[Math.floor(Math.random() * recent.length)]
      }
      return keyspace[Math.floor(Math.random() * keyspace.length)]
    },
  },
  frequency: {
    label: '📊 Frequency Skewed',
    desc: '20% of keys get 80% of requests — LFU excels here',
    generate: (keyspace) => {
      const hotKeys = keyspace.slice(0, Math.ceil(keyspace.length * 0.2))
      return Math.random() < 0.8
        ? hotKeys[Math.floor(Math.random() * hotKeys.length)]
        : keyspace[Math.floor(Math.random() * keyspace.length)]
    },
  },
  sequential: {
    label: '➡ Sequential Scan',
    desc: 'Keys accessed in order — FIFO and LRU both struggle',
    generate: (keyspace, tick) => keyspace[tick % keyspace.length],
  },
  cyclic: {
    label: '🔄 Cyclic (cache thrash)',
    desc: 'Repeating cycle slightly larger than cache — everyone loses',
    generate: (keyspace, tick) => {
      const cycleSize = Math.min(keyspace.length, 7)
      return keyspace[tick % cycleSize]
    },
  },
}
