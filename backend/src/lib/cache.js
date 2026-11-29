const MAX_CACHE_ITEMS = 500;

// Guarda no Map; se lotou, remove o item mais antigo (FIFO)
export function setWithLimit(map, key, value) {
  if (map.size >= MAX_CACHE_ITEMS) {
    const oldestKey = map.keys().next().value;
    map.delete(oldestKey);
  }
  map.set(key, value);
}
