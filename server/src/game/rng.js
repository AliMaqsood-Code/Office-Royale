// Mulberry32: tiny, fast, good enough for a card game.
export function createRng(seed = Date.now()) {
  let a = seed >>> 0;

  function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  // Integer in [0, max)
  function int(max) {
    return Math.floor(next() * max);
  }

  function pick(arr) {
    return arr[int(arr.length)];
  }

  // Fisher-Yates, returns a new array
  function shuffle(arr) {
    const out = [...arr];
    for (let i = out.length - 1; i > 0; i--) {
      const j = int(i + 1);
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  return { next, int, pick, shuffle, seed };
}