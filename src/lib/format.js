export function formatWhen(iso, tbd = false) {
  if (!iso) return 'Date to be announced';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Date to be announced';
  const date = d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
  if (tbd) return `${date}, time to be confirmed`;
  return `${date}, ${d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}`;
}

export const daysAway = (iso) => {
  if (!iso) return null;
  const diff = new Date(iso) - new Date();
  return Number.isNaN(diff) ? null : Math.round(diff / 86_400_000);
};

export function priceLine(event) {
  if (event.priceText) return event.priceText;
  if (event.priceMin == null) return 'Price not listed';
  return `${event.currency ?? ''}${Math.round(event.priceMin)}`.trim();
}

/** What the outing costs each person, and whether that clears the budget. */
export function costCheck(event, budget) {
  if (!budget || event?.priceMin == null) return null;
  const over = event.priceMin > budget;
  return { over, difference: Math.abs(Math.round(event.priceMin - budget)), currency: event.currency ?? '' };
}

export function mapsUrl(event) {
  if (event.latitude && event.longitude) return `https://www.google.com/maps/search/?api=1&query=${event.latitude},${event.longitude}`;
  const where = [event.venue, event.city].filter(Boolean).join(' ');
  return where ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(where)}` : null;
}
