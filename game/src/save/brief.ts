/** A store that forgets everything with the page, so your own playthrough is never touched. */
export const brief = (): Storage => { const m = new Map<string, string>(); return { get length() { return m.size; }, clear: () => m.clear(), key: (i) => [...m.keys()][i] ?? null, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); } }; };
