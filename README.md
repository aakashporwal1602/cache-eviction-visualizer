# Cache Eviction Visualizer

LRU vs LFU vs FIFO — interactive side-by-side comparison with real-time hit rates.

**Live Demo:** https://aakashporwal1602.github.io/cache-eviction-visualizer

---

## Features

- **Live simulation** — watch all 3 caches process the same requests simultaneously
- **5 access patterns** — Random, Temporal Locality, Frequency Skewed, Sequential Scan, Cyclic (Cache Thrash)
- **Real-time hit rates** — see which policy wins for each pattern
- **Cache state visualization** — watch items get evicted in real-time
- **Event log** — full request-by-request breakdown
- **Winner detection** — 👑 crown highlights the best-performing policy
- **Learn tab** — deep dive into mechanics, best/worst cases, real usage
- **Code tab** — Redis config + production Node.js LRU implementation

---

## Getting Started

```bash
git clone https://github.com/aakashporwal1602/cache-eviction-visualizer.git
cd cache-eviction-visualizer
npm install
npm start
```

**Deploy:**
```bash
npm run deploy
```

---

## Key Insights

| Pattern | Winner | Why |
|---|---|---|
| Temporal Locality | LRU | Recently used items likely used again |
| Frequency Skewed | LFU | Hot items stay, cold items evicted |
| Sequential Scan | FIFO | All equal, FIFO least overhead |
| Cyclic (thrash) | All lose | Cache size < working set |

---

Built by [Aakash Porwal](https://aakashporwal1602.github.io/aakash-porwal-portfolio) — Senior Software Engineer, Distributed Systems.
