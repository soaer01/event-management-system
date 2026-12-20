/* Ticketmaster, behind a serverless function.
 *
 * The API key stays on the server. A browser-side key would be visible to
 * anyone who opened the network tab and could be used until it was revoked.
 * Responses are cached at the edge, which also keeps the free quota intact.
 */

export const config = { runtime: 'edge' };

const BASE = 'https://app.ticketmaster.com/discovery/v2/events.json';

const json = (body, status = 200, cache = 'no-store') =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': cache } });

export default async function handler(request) {
  const key = globalThis.process?.env?.TICKETMASTER_API_KEY || globalThis.Netlify?.env?.get?.('TICKETMASTER_API_KEY');
  const params = new URL(request.url).searchParams;

  // Without a key the app still works, on a small bundled sample, so a visitor
  // can see what it does rather than an error.
  if (!key) return json({ demo: true, events: [], reason: 'no-key' }, 200, 'public, max-age=60');

  const query = new URLSearchParams({ apikey: key, size: params.get('size') || '24', sort: 'date,asc' });
  for (const [from, to] of [['q', 'keyword'], ['city', 'city'], ['category', 'classificationName'], ['country', 'countryCode']]) {
    const value = params.get(from);
    if (value) query.set(to, value.slice(0, 80));
  }
  const after = params.get('after');
  if (after) query.set('startDateTime', `${after}T00:00:00Z`);

  let upstream;
  try {
    upstream = await fetch(`${BASE}?${query}`, { headers: { accept: 'application/json' } });
  } catch {
    return json({ error: 'Could not reach the events service.' }, 502);
  }
  if (!upstream.ok) {
    return json({ error: 'The events service refused the request.', status: upstream.status }, 502);
  }

  const data = await upstream.json();
  const events = (data._embedded?.events ?? []).map(normalise).filter((e) => e.id && e.name);
  // Listings change slowly; a minute of edge cache removes most repeat calls.
  return json({ demo: false, events, total: data.page?.totalElements ?? events.length },
    200, 'public, max-age=60, s-maxage=300, stale-while-revalidate=600');
}

/** Flatten Ticketmaster's shape into the handful of fields the app shows. */
function normalise(e) {
  const venue = e._embedded?.venues?.[0];
  const image = (e.images ?? [])
    .filter((i) => i.ratio === '16_9' && i.width >= 640)
    .sort((a, b) => a.width - b.width)[0] ?? e.images?.[0];
  const range = e.priceRanges?.[0];
  return {
    id: e.id,
    name: e.name,
    startsAt: e.dates?.start?.dateTime ?? (e.dates?.start?.localDate ? `${e.dates.start.localDate}T19:00:00Z` : null),
    dateTbd: Boolean(e.dates?.start?.dateTBD || e.dates?.start?.timeTBA),
    venue: venue?.name ?? null,
    city: venue?.city?.name ?? null,
    country: venue?.country?.name ?? null,
    latitude: venue?.location?.latitude ? Number(venue.location.latitude) : null,
    longitude: venue?.location?.longitude ? Number(venue.location.longitude) : null,
    category: e.classifications?.[0]?.segment?.name ?? null,
    genre: e.classifications?.[0]?.genre?.name ?? null,
    imageUrl: image?.url ?? null,
    url: e.url ?? null,
    priceMin: range?.min ?? null,
    priceMax: range?.max ?? null,
    currency: range?.currency ?? null,
    priceText: range ? formatPrice(range) : null,
    status: e.dates?.status?.code ?? null,
  };
}

function formatPrice({ min, max, currency }) {
  const money = (v) => `${currency ?? ''}${Math.round(v)}`.trim();
  if (min == null && max == null) return null;
  if (min != null && max != null && Math.round(min) !== Math.round(max)) return `${money(min)}–${money(max)}`;
  return money(min ?? max);
}
