const MAX_CACHE_ITEMS = 500;

// Um dado guardado, com a hora (em milissegundos) em que deixa de valer
export interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

// Guarda no Map; se lotou, remove o item mais antigo (FIFO)
export function setWithLimit<K, V>(map: Map<K, V>, key: K, value: V): void {
  if (map.size >= MAX_CACHE_ITEMS) {
    const oldestKey = map.keys().next().value;
    if (oldestKey !== undefined) map.delete(oldestKey);
  }
  map.set(key, value);
}
