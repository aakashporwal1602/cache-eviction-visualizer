import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { LRUCache, LFUCache, FIFOCache, PATTERNS } from './algorithms'
import './App.css'

const KEYSPACE = ['A','B','C','D','E','F','G','H','I','J','K','L','M','N','O','P']
const POLICY_META = {
  LRU: { color: 'var(--lru)', bg: 'var(--lru-bg)', glow: 'var(--lru-glow)', emoji: '⏱', tagline: 'Forgets the oldest visitor' },
  LFU: { color: 'var(--lfu)', bg: 'var(--lfu-bg)', glow: 'var(--lfu-glow)', emoji: '📊', tagline: 'Keeps the most popular' },
  FIFO: { color: 'var(--fifo)', bg: 'var(--fifo-bg)', glow: 'var(--fifo-glow)', emoji: '🚶', tagline: 'First come, first out' },
}

function makeCaches(cap) {
  return { LRU: new LRUCache(cap), LFU: new LFUCache(cap), FIFO: new FIFOCache(cap) }
}

export default function App() {
  const [capacity, setCapacity] = useState(4)
  const [pattern, setPattern] = useState('temporal')
  const [running, setRunning] = useState(false)
  const [speed, setSpeed] = useState(600)
  const [tab, setTab] = useState('play')
  const [tick, setTick] = useState(0)
  const [lastKey, setLastKey] = useState(null)
  const [events, setEvents] = useState([]) // {key, results, ts}
  const [flashKey, setFlashKey] = useState(null)

  const cachesRef = useRef(makeCaches(capacity))
  const tickRef = useRef(0)
  const [cacheStates, setCacheStates] = useState({ LRU: [], LFU: [], FIFO: [] })
  const [stats, setStats] = useState({ LRU: { hits:0, misses:0, evictions:0, hitRate:0 }, LFU: { hits:0, misses:0, evictions:0, hitRate:0 }, FIFO: { hits:0, misses:0, evictions:0, hitRate:0 } })

  const syncState = useCallback(() => {
    const c = cachesRef.current
    setCacheStates({ LRU: c.LRU.getState(), LFU: c.LFU.getState(), FIFO: c.FIFO.getState() })
    setStats({
      LRU: { hits: c.LRU.hits, misses: c.LRU.misses, evictions: c.LRU.evictions, hitRate: c.LRU.hitRate },
      LFU: { hits: c.LFU.hits, misses: c.LFU.misses, evictions: c.LFU.evictions, hitRate: c.LFU.hitRate },
      FIFO: { hits: c.FIFO.hits, misses: c.FIFO.misses, evictions: c.FIFO.evictions, hitRate: c.FIFO.hitRate },
    })
  }, [])

  const step = useCallback(() => {
    const t = tickRef.current
    const key = PATTERNS[pattern].generate(KEYSPACE, t)
    tickRef.current++
    setTick(t + 1)
    setLastKey(key)
    setFlashKey(key)
    setTimeout(() => setFlashKey(null), 300)

    const c = cachesRef.current
    const results = {
      LRU: c.LRU.access(key),
      LFU: c.LFU.access(key),
      FIFO: c.FIFO.access(key),
    }

    setEvents(prev => [{
      key, t, id: Date.now() + Math.random(),
      lru: results.LRU, lfu: results.LFU, fifo: results.FIFO
    }, ...prev.slice(0, 39)])

    syncState()
  }, [pattern, syncState])

  const reset = useCallback(() => {
    setRunning(false)
    cachesRef.current = makeCaches(capacity)
    tickRef.current = 0
    setTick(0); setLastKey(null); setEvents([])
    setFlashKey(null)
    setCacheStates({ LRU: [], LFU: [], FIFO: [] })
    setStats({ LRU: { hits:0, misses:0, evictions:0, hitRate:0 }, LFU: { hits:0, misses:0, evictions:0, hitRate:0 }, FIFO: { hits:0, misses:0, evictions:0, hitRate:0 } })
  }, [capacity])

  const handleCapacity = (v) => {
    setCapacity(v)
    cachesRef.current = makeCaches(v)
    tickRef.current = 0
    setTick(0); setLastKey(null); setEvents([])
    syncState()
  }

  useEffect(() => {
    if (!running) return
    const id = setInterval(step, speed)
    return () => clearInterval(id)
  }, [running, speed, step])

  const winner = useMemo(() => {
    if (tick < 5) return null
    const rates = { LRU: stats.LRU.hitRate, LFU: stats.LFU.hitRate, FIFO: stats.FIFO.hitRate }
    const max = Math.max(...Object.values(rates))
    return Object.keys(rates).find(k => rates[k] === max)
  }, [stats, tick])

  return (
    <div className="app">
      <div className="hero">
        <div className="hero-pill">Cache Wars ⚔️</div>
        <h1 className="hero-title">
          <span className="grad-lru">LRU</span> vs{' '}
          <span className="grad-lfu">LFU</span> vs{' '}
          <span className="grad-fifo">FIFO</span>
        </h1>
        <p className="hero-sub">Which cache eviction policy wins? Run the simulation and find out.</p>
        <div className="hero-tabs">
          <button className={tab==='play'?'ht-active':''} onClick={()=>setTab('play')}>🎮 Playground</button>
          <button className={tab==='learn'?'ht-active':''} onClick={()=>setTab('learn')}>📖 How they work</button>
          <button className={tab==='code'?'ht-active':''} onClick={()=>setTab('code')}>💻 Code</button>
        </div>
      </div>

      {tab === 'play' && (
        <div className="play-wrap">
          {/* Controls */}
          <div className="controls-strip">
            <div className="ctrl-item">
              <span className="ctrl-lbl">Cache size</span>
              <div className="ctrl-row">
                {[2,3,4,5,6].map(n => (
                  <button key={n} className={`size-btn ${capacity===n?'active':''}`}
                    onClick={()=>handleCapacity(n)}>{n}</button>
                ))}
              </div>
            </div>
            <div className="ctrl-item">
              <span className="ctrl-lbl">Access pattern</span>
              <select className="pat-select" value={pattern} onChange={e=>{setPattern(e.target.value);reset()}}>
                {Object.entries(PATTERNS).map(([k,v])=><option key={k} value={k}>{v.label}</option>)}
              </select>
            </div>
            <div className="ctrl-item">
              <span className="ctrl-lbl">Speed — {speed}ms</span>
              <input type="range" min="150" max="1200" step="50" value={speed}
                onChange={e=>setSpeed(Number(e.target.value))} className="speed-slider" />
            </div>
            <div className="ctrl-item ctrl-btns">
              <button className={`btn-run ${running?'stop':''}`} onClick={()=>setRunning(r=>!r)}>
                {running ? '⏸ Pause' : '▶ Run'}
              </button>
              <button className="btn-step" onClick={step} disabled={running}>⏭ Step</button>
              <button className="btn-reset" onClick={reset}>↺</button>
            </div>
          </div>

          {/* Pattern hint */}
          <div className="pat-hint">
            <span className="pat-hint-icon">💡</span>
            {PATTERNS[pattern].desc}
          </div>

          {/* Last accessed key */}
          {lastKey && (
            <div className="last-key-row">
              <span className="lk-label">Last access:</span>
              <span className="lk-key" key={lastKey + tick}>{lastKey}</span>
              <span className="lk-tick">request #{tick}</span>
            </div>
          )}

          {/* Hit rate scoreboard */}
          <div className="scoreboard">
            {['LRU','LFU','FIFO'].map(p => {
              const m = POLICY_META[p]
              const s = stats[p]
              const isWinner = winner === p && tick >= 5
              return (
                <div key={p} className={`score-card ${isWinner?'winner':''}`} style={{'--pc':m.color,'--pg':m.glow,'--pbg':m.bg}}>
                  {isWinner && <div className="winner-crown">👑 Winning</div>}
                  <div className="sc-top">
                    <span className="sc-emoji">{m.emoji}</span>
                    <span className="sc-name" style={{color:m.color}}>{p}</span>
                    <span className="sc-tagline">{m.tagline}</span>
                  </div>
                  <div className="sc-rate">
                    <span className="sc-pct" key={s.hitRate}>{s.hitRate}%</span>
                    <span className="sc-rate-label">hit rate</span>
                  </div>
                  <div className="sc-bar-wrap">
                    <div className="sc-bar" style={{width:`${s.hitRate}%`, background:m.color}} />
                  </div>
                  <div className="sc-nums">
                    <span className="sc-hit">✓ {s.hits} hits</span>
                    <span className="sc-miss">✗ {s.misses} miss</span>
                    <span className="sc-evict">⬆ {s.evictions} evict</span>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Three cache displays */}
          <div className="caches-row">
            {['LRU','LFU','FIFO'].map(p => {
              const m = POLICY_META[p]
              const items = cacheStates[p]
              return (
                <div key={p} className="cache-panel" style={{'--pc':m.color,'--pbg':m.bg}}>
                  <div className="cp-header">
                    <span className="cp-name" style={{color:m.color}}>{p} Cache</span>
                    <span className="cp-size">{items.length}/{capacity}</span>
                  </div>
                  <div className="cp-slots">
                    {items.map((item, i) => {
                      const isFlash = item.key === flashKey
                      return (
                        <div key={item.key} className={`slot ${isFlash?'slot-flash':''} ${item.label.includes('evict')?'slot-danger':''}`}
                          style={{'--pc':m.color,'--pg':m.glow, animationDelay:`${i*30}ms`}}>
                          <span className="slot-key">{item.key}</span>
                          {item.freq !== undefined && <span className="slot-meta">×{item.freq}</span>}
                          {item.label && <span className={`slot-tag ${item.label.includes('evict')?'tag-evict':'tag-top'}`}>{item.label}</span>}
                        </div>
                      )
                    })}
                    {Array.from({length: capacity - items.length}).map((_,i) => (
                      <div key={`empty-${i}`} className="slot slot-empty">
                        <span className="slot-empty-txt">empty</span>
                      </div>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>

          {/* Event log */}
          {events.length > 0 && (
            <div className="event-log">
              <div className="el-title">📋 Request log</div>
              <div className="el-head">
                <span>Key</span><span>LRU</span><span>LFU</span><span>FIFO</span>
              </div>
              <div className="el-rows">
                {events.slice(0,20).map(e => (
                  <div key={e.id} className="el-row">
                    <span className="el-key">{e.key}</span>
                    <span className={`el-res ${e.lru.hit?'hit':'miss'}`}>{e.lru.hit?'HIT':'MISS'}{e.lru.evicted?` (evict ${e.lru.evicted})`:''}  </span>
                    <span className={`el-res ${e.lfu.hit?'hit':'miss'}`}>{e.lfu.hit?'HIT':'MISS'}{e.lfu.evicted?` (evict ${e.lfu.evicted})`:''}</span>
                    <span className={`el-res ${e.fifo.hit?'hit':'miss'}`}>{e.fifo.hit?'HIT':'MISS'}{e.fifo.evicted?` (evict ${e.fifo.evicted})`:''}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'learn' && <LearnPage />}
      {tab === 'code' && <CodePage />}

      <footer className="footer">
        <span>Built by <a href="https://aakashporwal1602.github.io/aakash-porwal-portfolio" target="_blank" rel="noreferrer">Aakash Porwal</a></span>
        <span className="fm">Redis · Distributed Systems · Backend Engineering</span>
      </footer>
    </div>
  )
}

function LearnPage() {
  const cards = [
    {
      name: 'LRU', color: 'var(--lru)', bg: 'var(--lru-bg)', emoji: '⏱',
      full: 'Least Recently Used',
      what: 'Evicts the item that was accessed the longest time ago. Assumes that if you haven\'t used something recently, you probably won\'t need it soon.',
      how: 'Internally uses a HashMap + Doubly Linked List. On every access, the item moves to the front. When full, the tail (LRU item) gets evicted. Both get and put are O(1).',
      best: 'Temporal locality — when recently accessed items are likely to be accessed again (browsing history, session data, API responses).',
      worst: 'Sequential scans or cyclic access patterns larger than cache size cause constant evictions.',
      real: 'Redis (default eviction), CDN page caches, CPU L1/L2 caches, browser cache.',
      code: `class LRUCache {
  constructor(cap) {
    this.cap = cap
    this.map = new Map() // key → value
    // Map preserves insertion order
    // Moving to end = marking as recently used
  }
  get(key) {
    if (!this.map.has(key)) return -1
    const val = this.map.get(key)
    this.map.delete(key)
    this.map.set(key, val) // move to end (MRU)
    return val
  }
  put(key, val) {
    if (this.map.has(key)) this.map.delete(key)
    else if (this.map.size >= this.cap) {
      // delete first (LRU) entry
      this.map.delete(this.map.keys().next().value)
    }
    this.map.set(key, val)
  }
}`,
    },
    {
      name: 'LFU', color: 'var(--lfu)', bg: 'var(--lfu-bg)', emoji: '📊',
      full: 'Least Frequently Used',
      what: 'Evicts the item that has been accessed the fewest number of times. Assumes popular items should stay in cache.',
      how: 'Uses a HashMap for keys + a frequency HashMap (freq → Set of keys). Tracks the minimum frequency. On access, increment frequency and move key to new freq bucket. Evict from min-freq bucket.',
      best: 'Frequency skewed workloads — when 20% of keys get 80% of requests (power law / Zipf distribution). Hot items stay cached forever.',
      worst: 'When access patterns shift over time — an item popular yesterday but irrelevant today will still stay (frequency pollution).',
      real: 'Content delivery for popular articles, trending product pages, DNS caches.',
      code: `class LFUCache {
  constructor(cap) {
    this.cap = cap
    this.keyMap = new Map()  // key → {val, freq}
    this.freqMap = new Map() // freq → Set of keys
    this.minFreq = 0
  }
  access(key) {
    if (!this.keyMap.has(key)) {
      // evict if full
      if (this.keyMap.size >= this.cap) {
        const lfu = this.freqMap.get(this.minFreq)
        const evict = lfu.values().next().value
        lfu.delete(evict); this.keyMap.delete(evict)
      }
      this.keyMap.set(key, { val: key, freq: 1 })
      if (!this.freqMap.has(1)) this.freqMap.set(1, new Set())
      this.freqMap.get(1).add(key)
      this.minFreq = 1
    } else {
      const item = this.keyMap.get(key)
      const f = item.freq
      this.freqMap.get(f).delete(key)
      item.freq++
      if (!this.freqMap.has(f+1)) this.freqMap.set(f+1, new Set())
      this.freqMap.get(f+1).add(key)
      if (this.minFreq === f && !this.freqMap.get(f).size)
        this.minFreq = f + 1
    }
  }
}`,
    },
    {
      name: 'FIFO', color: 'var(--fifo)', bg: 'var(--fifo-bg)', emoji: '🚶',
      full: 'First In, First Out',
      what: 'Evicts the item that has been in the cache the longest — regardless of how often or recently it was accessed. Simple queue: oldest in, first out.',
      how: 'Uses a Queue (array) and a Set for O(1) lookup. On miss, add to back of queue. On evict, remove from front. On hit, do nothing — position doesn\'t change.',
      best: 'Simple use cases where every item has roughly equal value over time. Works well when cache size >> working set.',
      worst: 'When popular items get evicted just because they were inserted early. A hot key accessed 1000 times can still be evicted before a cold key inserted 1 second later.',
      real: 'CPU page replacement (simplified), operating system buffer cache, message queues.',
      code: `class FIFOCache {
  constructor(cap) {
    this.cap = cap
    this.queue = []    // insertion order
    this.set = new Set() // O(1) lookup
  }
  access(key) {
    if (this.set.has(key)) {
      return 'HIT' // position doesn't change!
    }
    // cache miss
    if (this.queue.length >= this.cap) {
      const evicted = this.queue.shift() // remove oldest
      this.set.delete(evicted)
    }
    this.queue.push(key)  // add to back
    this.set.add(key)
    return 'MISS'
  }
}
// Key insight: FIFO doesn't track access order
// Once inserted, position is FIXED until evicted`,
    },
  ]

  return (
    <div className="learn-page">
      <div className="learn-header">
        <h2>How each policy works</h2>
        <p>Deep dive into the mechanics, tradeoffs, and real-world use cases.</p>
      </div>
      <div className="learn-grid">
        {cards.map(c => (
          <div key={c.name} className="learn-card" style={{'--pc':c.color,'--pbg':c.bg}}>
            <div className="lc-header">
              <span className="lc-emoji">{c.emoji}</span>
              <div>
                <div className="lc-name" style={{color:c.color}}>{c.name}</div>
                <div className="lc-full">{c.full}</div>
              </div>
            </div>
            <div className="lc-section"><div className="lc-label">What it does</div><p>{c.what}</p></div>
            <div className="lc-section"><div className="lc-label">How it works</div><p>{c.how}</p></div>
            <div className="lc-section best"><div className="lc-label">✅ Best for</div><p>{c.best}</p></div>
            <div className="lc-section worst"><div className="lc-label">⚠️ Worst case</div><p>{c.worst}</p></div>
            <div className="lc-section"><div className="lc-label">🏭 Real usage</div><p className="real-usage">{c.real}</p></div>
            <pre className="lc-code">{c.code}</pre>
          </div>
        ))}
      </div>
    </div>
  )
}

function CodePage() {
  const [copied, setCopied] = useState(null)
  const copy = (id, text) => {
    navigator.clipboard.writeText(text).then(() => { setCopied(id); setTimeout(()=>setCopied(null), 2000) })
  }

  const redisCode = `// Redis Cache Eviction Policies
// Set in redis.conf or via CONFIG SET

// LRU — evict least recently used keys
CONFIG SET maxmemory-policy allkeys-lru

// LFU — evict least frequently used keys
CONFIG SET maxmemory-policy allkeys-lfu

// FIFO-like — evict random keys (approximation)
CONFIG SET maxmemory-policy allkeys-random

// Set max memory limit
CONFIG SET maxmemory 256mb

// Check current policy
CONFIG GET maxmemory-policy

// Node.js with ioredis
const Redis = require('ioredis')
const redis = new Redis({
  maxRetriesPerRequest: 3,
})

// Cache-aside pattern with TTL
async function getUser(userId) {
  const cacheKey = \`user:\${userId}\`

  // 1. Check cache
  const cached = await redis.get(cacheKey)
  if (cached) {
    console.log('Cache HIT:', cacheKey)
    return JSON.parse(cached)
  }

  // 2. Cache miss — fetch from DB
  console.log('Cache MISS:', cacheKey)
  const user = await db.users.findById(userId)

  // 3. Store in cache with 1hr TTL
  await redis.setex(cacheKey, 3600, JSON.stringify(user))
  return user
}`

  const nodeCode = `// Production-ready LRU Cache — Node.js
// No dependencies, O(1) get and put

class LRUCache {
  constructor(capacity) {
    this.capacity = capacity
    this.map = new Map()
  }

  get(key) {
    if (!this.map.has(key)) return null  // cache miss
    const val = this.map.get(key)
    this.map.delete(key)
    this.map.set(key, val)  // move to MRU position
    return val
  }

  put(key, value) {
    if (this.map.has(key)) this.map.delete(key)
    else if (this.map.size >= this.capacity) {
      // evict least recently used
      this.map.delete(this.map.keys().next().value)
    }
    this.map.set(key, value)
  }

  has(key) { return this.map.has(key) }
  get size() { return this.map.size }
}

// Express middleware — in-memory LRU cache
const responseCache = new LRUCache(500)

app.get('/api/product/:id', async (req, res) => {
  const key = \`product:\${req.params.id}\`
  const cached = responseCache.get(key)

  if (cached) {
    res.set('X-Cache', 'HIT')
    return res.json(cached)
  }

  const data = await db.products.findById(req.params.id)
  responseCache.put(key, data)
  res.set('X-Cache', 'MISS')
  res.json(data)
})`

  const snippets = [
    { id: 'redis', title: 'Redis Configuration + Node.js', color: 'var(--lru)', code: redisCode },
    { id: 'node', title: 'LRU Cache — Node.js Production', color: 'var(--lfu)', code: nodeCode },
  ]

  return (
    <div className="code-page">
      <div className="learn-header">
        <h2>Production Code</h2>
        <p>Redis configuration and a production-ready Node.js LRU implementation.</p>
      </div>
      {snippets.map(s => (
        <div key={s.id} className="code-block">
          <div className="cb-header">
            <span style={{color:s.color, fontWeight:600}}>{s.title}</span>
            <button className="copy-btn" onClick={()=>copy(s.id, s.code)}>
              {copied===s.id?'✓ Copied':'Copy'}
            </button>
          </div>
          <pre className="cb-code"><code>{s.code}</code></pre>
        </div>
      ))}
    </div>
  )
}
