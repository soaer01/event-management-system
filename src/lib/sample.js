/* A few events bundled with the app.
 *
 * A deployment without a Ticketmaster key, or a visitor who is offline, still
 * gets something to plan with. They are clearly marked as samples so nobody
 * tries to buy a ticket for one.
 */
const soon = (days, hour = 19) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, 30, 0, 0);
  return d.toISOString();
};

export const SAMPLE_EVENTS = [
  { id: 'sample-1', name: 'Midweek Jazz at the Alhamra', startsAt: soon(6, 20), venue: 'Alhamra Arts Council', city: 'Lahore', country: 'Pakistan', category: 'Music', genre: 'Jazz', priceText: 'PKR 1500', priceMin: 1500, currency: 'PKR', sample: true },
  { id: 'sample-2', name: 'City vs Rovers, league match', startsAt: soon(9, 17), venue: 'Gaddafi Stadium', city: 'Lahore', country: 'Pakistan', category: 'Sports', genre: 'Football', priceText: 'PKR 800–2500', priceMin: 800, currency: 'PKR', sample: true },
  { id: 'sample-3', name: 'Stand-up night: open mic final', startsAt: soon(4, 21), venue: 'The Loft', city: 'Lahore', country: 'Pakistan', category: 'Arts & Theatre', genre: 'Comedy', priceText: 'PKR 1200', priceMin: 1200, currency: 'PKR', sample: true },
  { id: 'sample-4', name: 'Outdoor film: Kurosawa double bill', startsAt: soon(12, 18), venue: 'Bagh-e-Jinnah Lawn', city: 'Lahore', country: 'Pakistan', category: 'Film', genre: 'Screening', priceText: 'Free', priceMin: 0, currency: 'PKR', sample: true },
  { id: 'sample-5', name: 'Qawwali evening', startsAt: soon(15, 20), venue: 'Haveli Courtyard', city: 'Lahore', country: 'Pakistan', category: 'Music', genre: 'Folk', priceText: 'PKR 2000', priceMin: 2000, currency: 'PKR', sample: true },
  { id: 'sample-6', name: 'Saturday food market and live band', startsAt: soon(3, 16), venue: 'Packages Mall Plaza', city: 'Lahore', country: 'Pakistan', category: 'Miscellaneous', genre: 'Festival', priceText: 'Free entry', priceMin: 0, currency: 'PKR', sample: true },
];
