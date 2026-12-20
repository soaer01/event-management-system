/* Talking to the events function, with the last answer kept for offline use. */
import { SAMPLE_EVENTS } from './sample.js';

const CACHE = 'outing.lastResults';

export async function searchEvents(filters, signal) {
  const query = new URLSearchParams();
  for (const [k, v] of Object.entries(filters)) if (v) query.set(k, v);

  try {
    const res = await fetch(`/api/events?${query}`, { signal });
    if (!res.ok) throw new Error(`The search failed (${res.status}).`);
    const data = await res.json();
    if (data.demo || !data.events?.length) {
      return { events: filterSamples(SAMPLE_EVENTS, filters), source: data.demo ? 'sample' : 'empty' };
    }
    localStorage.setItem(CACHE, JSON.stringify({ at: Date.now(), events: data.events.slice(0, 40) }));
    return { events: data.events, source: 'live', total: data.total };
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    const cached = readCache();
    if (cached) return { events: filterSamples(cached.events, filters), source: 'cache', cachedAt: cached.at };
    return { events: filterSamples(SAMPLE_EVENTS, filters), source: 'sample', error: err.message };
  }
}

function readCache() {
  try {
    const raw = JSON.parse(localStorage.getItem(CACHE) || 'null');
    return raw?.events?.length ? raw : null;
  } catch { return null; }
}

/** The same filters applied locally, so sample and cached results still respond. */
function filterSamples(events, { q, city, category }) {
  const match = (value, term) => !term || String(value ?? '').toLowerCase().includes(term.toLowerCase());
  return events.filter((e) =>
    (!q || match(e.name, q) || match(e.genre, q) || match(e.venue, q)) &&
    match(e.city, city) && match(e.category, category));
}
